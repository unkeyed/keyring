import { Link } from "react-router";
import { KeyringArt } from "../components/KeyringArt";
import { useProviders } from "../queries";
import { CodeBlock, Icon } from "../ui";

export function signupCurl(origin: string): string {
  return `curl -X POST ${origin}/v1/signups \\
  -H "Authorization: Bearer $KEYRING_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"email": "ada@example.com", "name": "Ada Lovelace"}'`;
}

const choice = "flex w-full cursor-pointer items-center gap-3.5 p-4 text-left transition-colors hover:bg-header focus-visible:outline-offset-[-3px] sm:p-5";
const tile = "grid size-10 shrink-0 place-items-center rounded-surface border border-line bg-header text-muted";

/** Different ways to bring people in, all optional. */
export function Onboarding({ onNew }: { onNew: () => void }) {
  const providers = useProviders();
  const connected = providers.data?.filter((p) => p.connected).map((p) => p.title) ?? [];
  const listening = connected.length > 0;

  return (
    <div className="mx-auto flex min-h-full max-w-[37rem] flex-col justify-center px-4 pt-2 pb-16 sm:pb-24">
      <KeyringArt small />
      <div className="mt-4 text-center">
        <h2 className="text-2xl font-semibold text-balance md:text-3xl">
          {listening ? "Ready for your first sign-up" : "Add your first contact"}
        </h2>
        <p className="mx-auto mt-2 max-w-[26rem] text-sm leading-5.5 text-balance text-muted">
          {listening
            ? `Listening for sign-ups from ${new Intl.ListFormat("en").format(connected)}. New contacts will appear here automatically.`
            : "Bring in new sign-ups automatically or add the people you already know."}
        </p>
      </div>
      <div className="mt-7 divide-y divide-line overflow-hidden rounded-overlay border border-line bg-surface shadow-raised">
        <Link to="/settings/providers" className={choice}>
          <span className="grid size-10 shrink-0 place-items-center rounded-surface border border-accent/15 bg-accent-soft text-accent-fg">
            <Icon name="plug" className="size-5" />
          </span>
          <span className="flex-1">
            <span className="block text-sm font-semibold">{listening ? "Manage providers" : "Connect a provider"}</span>
            <span className="mt-0.5 block text-ui text-muted">Sync sign-ups from your auth provider.</span>
          </span>
          <Icon name="arrowRight" className="size-4 text-muted" />
        </Link>
        <details className="group">
          <summary className={choice}>
            <span className={tile}><Icon name="code" className="size-5" /></span>
            <span className="flex-1">
              <span className="block text-sm font-semibold">Send sign-ups with the API</span>
              <span className="mt-0.5 block text-ui text-muted">Call Keyring from your own backend.</span>
            </span>
            <Icon name="down" className="size-4 text-muted transition-transform group-open:rotate-180" />
          </summary>
          <div className="space-y-3 px-4 pt-1 pb-5 sm:px-5">
            <p className="text-ui text-muted">
              <Link to="/settings/keys" className="font-medium text-fg underline underline-offset-2">Create an API key</Link> with read and edit access, then run this example.
            </p>
            <CodeBlock label="Add a sign-up" code={signupCurl(location.origin)} />
          </div>
        </details>
        <button type="button" onClick={onNew} className={choice}>
          <span className={tile}><Icon name="person" className="size-5" /></span>
          <span className="flex-1">
            <span className="block text-sm font-semibold">Add a contact by hand</span>
            <span className="mt-0.5 block text-ui text-muted">An email address is all you need.</span>
          </span>
          <Icon name="arrowRight" className="size-4 text-muted" />
        </button>
      </div>
    </div>
  );
}
