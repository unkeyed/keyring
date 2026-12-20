import { useState } from "react";
import { Link } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type CreatedKey } from "../../api";
import { keys, useMe } from "../../queries";
import { Card, CodeBlock, ConfirmButton, EmptyState, ErrorNote, Icon, PageSpinner, RelativeTime } from "../../ui";
import { signupCurl } from "../Onboarding";
import { CreateKeyForm, NewKey } from "./ApiKeys";
import { SettingsHeader, SettingsSubhead } from "./Settings";

export function snippets(origin: string, key: string) {
  return {
    claude: `claude mcp add --transport http keyring ${origin}/mcp`,
    cursor: JSON.stringify({ mcpServers: { keyring: { url: `${origin}/mcp` } } }, null, 2),
    curl: `curl "${origin}/v1/contacts?q=acme.com" \\\n  -H "Authorization: Bearer ${key}"`,
  };
}

export function Agents() {
  const [created, setCreated] = useState<CreatedKey | null>(null);
  const me = useMe();
  const s = snippets(location.origin, created?.key ?? "<your-api-key>");

  return (
    <>
      <SettingsHeader title="Agents & MCP">
        Let an agent search and update contacts as you. Connect a client to <code className="font-mono text-fg">/mcp</code> or use an API key for REST requests.
      </SettingsHeader>

      <section className="space-y-4">
        <SettingsSubhead className="mb-0">Connect an MCP client</SettingsSubhead>
        <CodeBlock label="Claude Code" code={s.claude} />
        <CodeBlock label="Cursor (.cursor/mcp.json)" code={s.cursor} />
        <p className="text-sm text-muted">
          When the client opens your browser, sign in and check the app name and return address before approving.
          The agent can then act as you. Its changes appear on the timeline as{" "}
          <span className="font-medium text-fg">Claude Code (via {me.data?.label ?? "you"})</span>.
        </p>
      </section>

      <section className="mt-8">
        <SettingsSubhead>Connected apps</SettingsSubhead>
        <ConnectedApps />
      </section>

      <section className="mt-8 space-y-4">
        <SettingsSubhead className="mb-0">REST API</SettingsSubhead>
        {created ? (
          <NewKey k={created} />
        ) : (
          <>
            <CreateKeyForm defaultName="Signup backend" defaultDays={0} allowReadOnly={false} onCreated={setCreated} />
            <p className="text-xs text-faint">
              The snippets below fill in with the new key. You can also manage keys under{" "}
              <Link to="/settings/keys" className="text-fg underline underline-offset-2 hover:opacity-70">
                API keys
              </Link>
              .
            </p>
          </>
        )}
        <CodeBlock label="REST (curl)" code={s.curl} />
        <CodeBlock label="Send a sign-up from any backend" code={signupCurl(location.origin).replace("$KEYRING_API_KEY", created?.key ?? "$KEYRING_API_KEY")} />
        <p className="text-xs text-muted">
          Every route is described in{" "}
          <a href="/v1/openapi.yaml" className="text-fg underline underline-offset-2 hover:opacity-70">
            openapi.yaml
          </a>
          .
        </p>
      </section>
    </>
  );
}

/** Every app someone on the team approved, so anyone can cut one off. */
function ConnectedApps() {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: keys.apps, queryFn: async () => (await api.apps.list()) ?? [] });
  const revoke = useMutation({
    mutationFn: api.apps.revoke,
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.apps }),
  });

  if (list.isPending) return <PageSpinner />;
  return (
    <>
      {list.data?.length === 0 ? (
        <EmptyState icon="plug" title="No apps connected">
          An MCP client shows up here once someone approves it in the browser.
        </EmptyState>
      ) : (
        <Card>
          <ul aria-label="Connected apps" className="divide-y divide-line">
            {list.data?.map((a) => (
              <li key={a.id} className="flex items-center gap-3 px-4 py-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-control bg-subtle text-muted">
                  <Icon name="bot" className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                    <span className="min-w-0 truncate font-medium" title={a.name}>
                      {a.name}
                    </span>
                    <span className="min-w-0 truncate text-xs text-muted">acts as {a.approved_by}</span>
                  </div>
                  <div className="text-xs text-muted">
                    Approved <RelativeTime iso={a.created_at} /> · {a.last_used_at ? <>used <RelativeTime iso={a.last_used_at} /></> : "never used"}
                  </div>
                </div>
                <ConfirmButton label={`Disconnect ${a.name}`} confirmLabel="Disconnect?" onConfirm={() => revoke.mutate(a.id)} disabled={revoke.isPending}>
                  Disconnect
                </ConfirmButton>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <div className="mt-2 empty:hidden">
        <ErrorNote error={list.error ?? revoke.error} />
      </div>
    </>
  );
}
