import { jobStates } from "../../api";
import { useStatus } from "../../queries";
import { CodeBlock, cx, enrichmentStates, ErrorNote, Icon, PageSpinner, RelativeTime } from "../../ui";
import { SettingsHeader, SettingsSubhead } from "./Settings";

export function Enrichment() {
  const status = useStatus({ poll: true });
  const s = status.data;

  return (
    <>
      <SettingsHeader title="Enrichment">
        Fill in job titles, locations and company details with context.dev. Keyring skips free email domains like Gmail and keeps any edits you make.
      </SettingsHeader>
      {status.isPending && <PageSpinner />}
      <ErrorNote error={status.error} />

      {s && (
        <>
          {s.enrichment_halt ? (
            <div className="flex items-start gap-3 rounded-surface border border-warn/40 bg-warn-soft p-4 text-warn">
              <Icon name="alert" className="mt-0.5 size-4" />
              <div className="min-w-0 text-sm [overflow-wrap:anywhere]">
                <div className="font-semibold">Paused: context.dev rejected the request</div>
                <div className="mt-0.5">{s.enrichment_halt.reason}</div>
                <div className="mt-2 text-xs opacity-80">
                  Workers try again <RelativeTime iso={s.enrichment_halt.until} />. If the plan ran out, upgrade it on context.dev and enrichment resumes
                  then. If the key was revoked, set a new one below. Queued records wait; none are lost.
                </div>
              </div>
            </div>
          ) : s.enrichment_daily_limit > 0 && s.enrichment_calls_today >= s.enrichment_daily_limit ? (
            <div className="flex items-start gap-3 rounded-surface border border-warn/40 bg-warn-soft p-4 text-warn">
              <Icon name="alert" className="mt-0.5 size-4" />
              <div className="min-w-0 text-sm">
                <div className="font-semibold">Paused: today&apos;s limit of {s.enrichment_daily_limit.toLocaleString()} lookups is used up</div>
                <div className="mt-2 text-xs opacity-80">
                  Queued records are looked up after midnight UTC. Raise <code className="font-mono">ENRICHMENT_DAILY_LIMIT</code> and restart to go on today.
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-surface border border-line bg-header p-4">
              <span className={cx("grid size-10 shrink-0 place-items-center rounded-surface", s.enrichment_enabled ? "bg-success-soft text-success" : "border border-line bg-surface text-muted")}>
                <Icon name="sparkles" className="size-5" />
              </span>
              <div>
                <p className="font-semibold">{s.enrichment_enabled ? "Enrichment is on" : "Enrichment is off"}</p>
                <p className="mt-0.5 text-ui text-muted">{s.enrichment_enabled ? "New sign-ups are looked up within seconds." : "Queued records will be enriched when you add a key."}</p>
              </div>
            </div>
          )}
          {s.enrichment_enabled && (
            <p className="mt-2 text-xs text-muted">
              {s.enrichment_calls_today.toLocaleString()}
              {s.enrichment_daily_limit > 0 ? ` of ${s.enrichment_daily_limit.toLocaleString()}` : ""} lookups today (UTC). The limit,{" "}
              <code className="font-mono">ENRICHMENT_DAILY_LIMIT</code>, keeps a leaked key or a flood of sign-ups from spending your context.dev credits.
            </p>
          )}

          <div className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-surface border border-line bg-line sm:grid-cols-5">
            {jobStates.map((j) => (
              <div key={j} className="bg-surface p-4 last:col-span-2 sm:last:col-span-1">
                <div className="text-xs text-muted" title={enrichmentStates[j].help}>
                  {j === "failed" ? "Failed" : j === "skipped" ? "Skipped" : enrichmentStates[j].label}
                </div>
                <div className="mt-1 text-2xl font-semibold tabular-nums">{(s.jobs?.[j] ?? 0).toLocaleString()}</div>
              </div>
            ))}
          </div>

          {(!s.enrichment_enabled || s.enrichment_halt) && (
            <section className="mt-8 space-y-3 text-sm">
              <SettingsSubhead className="mb-0">{s.enrichment_enabled ? "Replace the key" : "Turn on enrichment"}</SettingsSubhead>
              <ol className="list-decimal space-y-2 pl-5 text-muted">
                <li>
                  Create an API key at{" "}
                  <a href="https://context.dev" target="_blank" rel="noreferrer noopener" className="text-fg underline underline-offset-2 hover:opacity-70">
                    context.dev
                  </a>
                  .
                </li>
                <li>
                  Set <code className="font-mono text-fg">CONTEXT_DEV_API_KEY</code> in your Unkey project’s environment variables or in your Docker Compose <code className="font-mono text-fg">.env</code> file.
                </li>
                <li>Restart Keyring to start processing the queue.</li>
              </ol>
              <CodeBlock code="CONTEXT_DEV_API_KEY=ctx_..." />
            </section>
          )}
        </>
      )}
    </>
  );
}
