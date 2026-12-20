import { useEffect, useState, type KeyboardEvent, type ReactNode } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { api } from "../api";
import { companyLabel, contactLabel } from "../format";
import { keys } from "../queries";
import { Avatar, Button, CompanyLogo, cx, ErrorNote, Icon, Kbd, Spinner, useModal, useWide, type IconName } from "../ui";
import { settingsSections } from "../pages/settings/Settings";

type Destination = { label: string; to: string; icon: IconName };
type Result = { to: string; label: string; detail?: string; graphic: ReactNode; group: string };

const optionId = (i: number) => `quick-find-${i}`;

/** The input keeps focus while arrow keys move through people, companies and pages. */
export default function QuickFind({ destinations, onClose }: { destinations: Destination[]; onClose: () => void }) {
  const ref = useModal(true);
  const navigate = useNavigate();
  const wide = useWide();
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const term = draft.trim();
  useEffect(() => {
    if (!term) return setQuery("");
    const timer = window.setTimeout(() => setQuery(term), 160);
    return () => window.clearTimeout(timer);
  }, [term]);

  const contacts = useQuery({
    queryKey: [...keys.contacts, "quick-find", query],
    queryFn: () => api.contacts.search({ q: query, limit: 4 }),
    enabled: query === term,
    placeholderData: keepPreviousData,
  });
  const companies = useQuery({
    queryKey: [...keys.companies, "quick-find", query],
    queryFn: () => api.companies.search({ q: query, limit: 4 }),
    enabled: !!query && query === term,
    placeholderData: keepPreviousData,
  });
  const busy = term !== query || contacts.isPending || contacts.isPlaceholderData || (!!query && (companies.isPending || companies.isPlaceholderData));
  const pages = [...destinations, ...settingsSections.map((s) => ({ ...s, to: `/settings/${s.path}` }))];
  const results: Result[] = [
    ...(contacts.data?.items ?? []).map((c) => ({
      group: query ? "Contacts" : "Newest contacts",
      to: `/contacts/${c.id}`,
      label: contactLabel(c),
      detail: c.name ? c.email : undefined,
      graphic: <Avatar src={c.avatar_url} label={contactLabel(c)} size={32} />,
    })),
    ...(query ? companies.data?.items ?? [] : []).map((c) => ({
      group: "Companies",
      to: `/companies/${c.id}`,
      label: companyLabel(c),
      detail: c.name ? c.domain : undefined,
      graphic: <CompanyLogo company={c} size={32} />,
    })),
    ...(query ? pages.filter((p) => p.label.toLowerCase().includes(query.toLowerCase())) : destinations).map((p) => ({
      group: "Go to",
      to: p.to,
      label: p.label,
      graphic: <span className="grid size-8 place-items-center rounded-control bg-subtle text-muted"><Icon name={p.icon} /></span>,
    })),
  ];
  const active = Math.min(selected, results.length - 1);
  const close = () => ref.current?.close();
  const choose = (result: Result) => {
    if (busy) return;
    close();
    void navigate(result.to, { viewTransition: true });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || busy || !results.length) return;
    if (event.key === "Enter") {
      event.preventDefault();
      choose(results[active]);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      const index = (active + step + results.length) % results.length;
      setSelected(index);
      document.getElementById(optionId(index))?.scrollIntoView({ block: "nearest" });
    }
  };

  return (
    <dialog
      ref={ref}
      aria-label="Quick find"
      onClick={(e) => e.target === ref.current && close()}
      onClose={onClose}
      className="mx-auto mt-[min(12dvh,7rem)] w-[calc(100%-1.5rem)] max-w-xl overflow-hidden rounded-overlay border-0 bg-surface p-0 text-fg shadow-floating max-sm:mt-3"
    >
      <div className="flex max-h-[min(78dvh,38rem)] flex-col max-sm:max-h-[calc(100dvh-1.5rem)]">
        <div className="flex h-15 shrink-0 items-center gap-3 border-b border-line pr-3 pl-5 focus-within:border-ring">
          <Icon name="search" className="size-5 text-muted" />
          <input
            data-autofocus
            role="combobox"
            aria-label="Find contacts, companies or pages"
            aria-expanded="true"
            aria-controls="quick-find-list"
            aria-autocomplete="list"
            aria-activedescendant={!busy && active >= 0 ? optionId(active) : undefined}
            autoComplete="off"
            enterKeyHint="go"
            placeholder={wide ? "Find contacts, companies or pages" : "Quick find"}
            className="h-full min-w-0 flex-1 text-base placeholder:text-faint focus:outline-none"
            value={draft}
            onChange={(e) => { setDraft(e.target.value); setSelected(0); }}
            onKeyDown={onKeyDown}
          />
          {busy && <Spinner className="size-4 shrink-0 text-muted" />}
          <Button variant="ghost" size="sm" aria-label="Close" className="w-8 px-0" onClick={close}><Icon name="x" /></Button>
        </div>
        <div className="relative min-h-0 overflow-y-auto p-2">
          <ErrorNote error={contacts.error ?? companies.error} />
          <div role="listbox" id="quick-find-list" aria-label="Results" aria-busy={busy} className="space-y-0.5 transition-opacity aria-busy:pointer-events-none aria-busy:opacity-50">
            {results.map((r, i) => (
              <div key={r.to} role="presentation">
                {results[i - 1]?.group !== r.group && <div aria-hidden="true" className="px-3 pt-3 pb-1.5 text-xs font-medium text-muted">{r.group}</div>}
                <div
                  role="option"
                  id={optionId(i)}
                  aria-selected={active === i}
                  onClick={() => choose(r)}
                  onMouseMove={() => setSelected(i)}
                  className={cx("flex min-h-12 cursor-pointer items-center gap-3 rounded-control px-3 py-2", active === i && "bg-subtle")}
                >
                  {r.graphic}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium"><span className="sr-only">{r.group}, </span>{r.label}</span>
                    {r.detail && <span className="block truncate text-ui text-muted">{r.detail}</span>}
                  </span>
                  {active === i && <Icon name="arrowRight" className="size-4 text-muted" />}
                </div>
              </div>
            ))}
          </div>
          {!busy && !results.length && !contacts.isError && !companies.isError && (
            <p role="status" className="px-5 py-10 text-center text-sm text-muted [overflow-wrap:anywhere]">No matches for “{query}”</p>
          )}
        </div>
        <div className="hidden shrink-0 items-center gap-2 border-t border-line bg-header px-4 py-3 text-xs text-muted sm:flex">
          <span className="flex gap-1"><Kbd large>↑</Kbd><Kbd large>↓</Kbd></span> Move
          <span className="ml-3"><Kbd large>↵</Kbd></span> Open
          <span className="ml-auto"><Kbd large>Esc</Kbd></span> Close
        </div>
      </div>
    </dialog>
  );
}
