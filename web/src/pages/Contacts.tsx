import { useEffect, useRef, useState, type RefObject } from "react";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router";
import { api, parseID, type CompanyID, type Contact, type ContactQuery, type ProviderStatus } from "../api";
import { companyLabel, contactLabel } from "../format";
import { keys, usePrefetch, useProviders, useStages, useStatus, useTags } from "../queries";
import { Avatar, Badge, Button, cx, EmptyState, ErrorNote, Icon, inputClass, ListSkeleton, RelativeTime, selectClass, useWide } from "../ui";
import { DirectoryHeader, DirectoryToolbar, directoryCard, directoryGrid, mobileRow, useDirectoryRows, useDirectoryView, type DirectoryRow } from "../components/Directory";
import { StageBadge, stageLabel } from "../components/Stage";
import { ProviderMark } from "../components/ProviderMark";
import { NewContactDialog } from "../components/CreateDialogs";
import { Onboarding } from "./Onboarding";

const ranges = {
  "": { label: "Any time", days: 0 },
  "1d": { label: "Last 24 hours", days: 1 },
  "7d": { label: "Last 7 days", days: 7 },
  "30d": { label: "Last 30 days", days: 30 },
  "90d": { label: "Last 90 days", days: 90 },
  custom: { label: "Custom", days: 0 },
} as const;
type Range = keyof typeof ranges;

/** The list's filters, exactly as they sit in the URL, so links and Back keep them. */
interface Filters {
  q: string;
  stage: string;
  tag: string;
  provider: string;
  company: CompanyID | null;
  signed: Range;
  after: string; // YYYY-MM-DD, with signed = custom
  before: string;
}

function readFilters(p: URLSearchParams): Filters {
  const signed = p.get("signed") ?? "";
  return {
    q: p.get("q") ?? "",
    stage: p.get("stage") ?? "",
    tag: p.get("tag") ?? "",
    provider: p.get("provider") ?? "",
    company: parseID<CompanyID>(p.get("company") ?? undefined),
    signed: Object.hasOwn(ranges, signed) ? (signed as Range) : "",
    after: p.get("after") ?? "",
    before: p.get("before") ?? "",
  };
}

/** Filters other than the search box, which is always visible. */
const activeFilters = (f: Filters) => [f.stage, f.tag, f.provider, f.company, f.signed].filter(Boolean).length;
const isFiltered = (f: Filters) => Boolean(f.q) || activeFilters(f) > 0;

const startOfDay = (ymd: string, plusDays = 0) => {
  const d = new Date(`${ymd}T00:00:00`);
  if (Number.isNaN(d.getTime())) return undefined;
  d.setDate(d.getDate() + plusDays);
  return d.toISOString();
};

/** Relative ranges resolve when the page is fetched, so the query key stays stable. */
function toQuery(f: Filters, cursor: string | undefined): ContactQuery {
  const q: ContactQuery = {
    q: f.q.trim() || undefined,
    stage: f.stage || undefined,
    tag: f.tag || undefined,
    provider: f.provider || undefined,
    company_id: f.company ?? undefined,
    cursor,
    limit: 50,
  };
  const days = ranges[f.signed].days;
  if (days) q.signed_up_after = new Date(Date.now() - days * 86_400_000).toISOString();
  if (f.signed === "custom") {
    if (f.after) q.signed_up_after = startOfDay(f.after);
    if (f.before) q.signed_up_before = startOfDay(f.before, 1);
  }
  return q;
}

export function Contacts() {
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params);
  const filtered = isFiltered(filters);
  const status = useStatus();
  const wide = useWide();

  const setFilter = (patch: Partial<Record<keyof Filters, string>>) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(patch)) {
          if (v) next.set(k, v);
          else next.delete(k);
        }
        return next;
      },
      { replace: true },
    );
  };

  const list = useInfiniteQuery({
    queryKey: [...keys.contacts, filters],
    queryFn: ({ pageParam }) => api.contacts.search(toQuery(filters, pageParam)),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.next_cursor || undefined,
    placeholderData: (prev) => prev,
    // New sign-ups show up without a reload; faster while waiting for the very
    // first. Paged-in lists stay put, since a refetch would re-request every page.
    refetchInterval: (q) => {
      const pages = q.state.data?.pages ?? [];
      if (pages.length > 1) return false;
      if (pages[0]?.items?.length) return 15_000;
      return filtered ? false : 4_000;
    },
  });
  const rows = list.data?.pages.flatMap((p) => p.items ?? []) ?? [];
  const empty = list.isSuccess && rows.length === 0;
  const stale = list.isPlaceholderData;
  const qc = useQueryClient();
  // The list polls for sign-ups. Refresh related views only when the newest record changes.
  const firstId = rows[0]?.id ?? null;
  const previousFirst = useRef<typeof firstId | undefined>(undefined);
  useEffect(() => {
    if (!list.isSuccess || stale || filtered) return;
    if (previousFirst.current !== undefined && previousFirst.current !== firstId) {
      void qc.invalidateQueries({ queryKey: keys.status });
      void qc.invalidateQueries({ queryKey: keys.tags });
      void qc.invalidateQueries({ queryKey: keys.companies });
    }
    previousFirst.current = firstId;
  }, [filtered, firstId, list.isSuccess, qc, stale]);

  const [creating, setCreating] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const prefetch = usePrefetch();

  const navigation = useDirectoryRows({
    rows,
    ready: list.isSuccess && !stale,
    listRef,
    searchRef,
    onNew: () => setCreating(true),
    onNearEnd: () => list.hasNextPage && !list.isFetchingNextPage && void list.fetchNextPage(),
  });

  const clear = () => setParams({}, { replace: true });
  const view = useDirectoryView("Contacts");
  const providers = useProviders();
  const hasList = filtered || !empty;

  const rowProps = (c: Contact, i: number) => ({
    c,
    ...navigation(c.id, i),
    onPrefetch: () => prefetch.contact(c.id),
  });

  return (
    <>
      <DirectoryHeader
        title="Contacts"
        loaded={rows.length}
        total={status.data?.contacts}
        filtered={filtered}
        more={list.hasNextPage}
        onNew={() => setCreating(true)}
        shortcuts={hasList}
      />
      <NewContactDialog open={creating} onClose={() => setCreating(false)} />
      {hasList && (
        <Toolbar filters={filters} setFilter={setFilter} searchRef={searchRef} onClear={clear} busy={stale} view={view} providers={providers.data} />
      )}

      <div ref={listRef} aria-busy={stale || list.isPending} className={cx("relative min-h-0 flex-1 overflow-auto transition-opacity", stale && "opacity-60")}>
        {list.isPending ? (
          <ListSkeleton />
        ) : list.isError && rows.length === 0 ? (
          <div className="p-5">
            <ErrorNote error={list.error} />
          </div>
        ) : empty && !filtered ? (
          <Onboarding onNew={() => setCreating(true)} />
        ) : empty ? (
          <div className="mx-auto max-w-md px-4 py-16">
            <EmptyState icon="search" title="No contacts match" action={<Button onClick={clear}>Clear filters</Button>}>
              {filters.q ? `No results for “${filters.q}”. Try a different name, email or company.` : "Try changing a filter to see more people."}
            </EmptyState>
          </div>
        ) : !wide || view.view === "grid" ? (
          <ul aria-label="Contacts" data-grid={wide || undefined} className={wide ? directoryGrid : "divide-y divide-line"}>
            {rows.map((c, i) => (
              <li key={c.id} className="min-w-0">
                {wide ? <ContactCard {...rowProps(c, i)} /> : <ContactItem {...rowProps(c, i)} />}
              </li>
            ))}
          </ul>
        ) : (
          <table className="directory" aria-label="Contacts">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col" className="w-[21%]">Company</th>
                <th scope="col" className="w-31 xl:w-[13%]">Stage</th>
                <th scope="col" className="hidden w-[15%] min-[900px]:table-cell">Tags</th>
                <th scope="col" className="hidden w-[14%] xl:table-cell">Source</th>
                <th scope="col" className="w-34 xl:w-38" aria-sort="descending">
                  <span className="inline-flex items-center gap-1">Signed up <Icon name="arrowDown" className="size-3.5" /></span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c, i) => (
                <ContactRow key={c.id} {...rowProps(c, i)} providers={providers.data} />
              ))}
            </tbody>
          </table>
        )}
        {list.hasNextPage && (
          <div className="flex justify-center py-4">
            <Button size="sm" onClick={() => void list.fetchNextPage()} disabled={list.isFetchingNextPage}>
              {list.isFetchingNextPage ? "Loading…" : "Load more"}
            </Button>
          </div>
        )}
      </div>
    </>
  );
}

function Tag({ tag, className }: { tag: string; className?: string }) {
  return (
    <Badge tone="outline" title={tag} className={cx("min-w-0", className)}>
      <span className="truncate">{tag}</span>
    </Badge>
  );
}

/** One tag up to xl, two from there, then a count of the rest, so no tag is ever cut to a sliver. */
function TagCell({ tags }: { tags: string[] }) {
  if (tags.length === 0) return null;
  return (
    <div className="flex min-w-0 items-center gap-1" title={tags.join(", ")}>
      <Tag tag={tags[0]} />
      {tags[1] && <Tag tag={tags[1]} className="max-xl:hidden" />}
      {tags.length > 1 && <span className="shrink-0 text-xs text-faint xl:hidden">+{tags.length - 1}</span>}
      {tags.length > 2 && <span className="hidden shrink-0 text-xs text-faint xl:inline">+{tags.length - 2}</span>}
    </div>
  );
}

type ContactProps = DirectoryRow & { c: Contact; onPrefetch: () => void };

function ContactRow({ c, link, row, onOpen, onPrefetch, providers }: ContactProps & { providers?: ProviderStatus[] }) {
  const label = contactLabel(c);
  const company = c.company && companyLabel(c.company);
  const sources = c.providers?.map((id) => providers?.find((p) => p.name === id)?.title ?? id).join(", ") || "Manual";
  return (
    <tr
      {...row}
      onFocus={() => (row.onFocus(), onPrefetch())}
      onMouseEnter={onPrefetch}
      onClick={onOpen}
    >
      <td>
        <div className="flex min-w-0 items-center gap-3">
          <Avatar src={c.avatar_url} label={label} size={36} />
          <div className="min-w-0">
            <Link {...link} className="block truncate font-medium hover:underline" tabIndex={-1} title={label}>
              {label}
            </Link>
            {c.name && <div className="mt-0.5 truncate text-ui text-muted" title={c.email}>{c.email}</div>}
          </div>
        </div>
      </td>
      <td>
        {c.company && (
          <Link to={`/companies/${c.company.id}`} viewTransition onClick={(e) => e.stopPropagation()} className="block w-fit max-w-full truncate rounded-inner text-sm hover:underline" title={company ?? undefined} tabIndex={row.tabIndex}>
            {company}
          </Link>
        )}
        {c.title && <p className="mt-0.5 truncate text-ui text-muted" title={c.title}>{c.title}</p>}
        {!company && !c.title && <span className="text-faint">—</span>}
      </td>
      <td><StageBadge name={c.stage} /></td>
      <td className="hidden min-[900px]:table-cell"><TagCell tags={c.tags ?? []} /></td>
      <td className="hidden text-ui text-muted xl:table-cell">
        <span className="flex items-center gap-2" title={sources}>
          <ProviderMark name={c.providers?.[0] ?? ""} className="size-3.5" />
          <span className="truncate">{sources}</span>
        </span>
      </td>
      <td className="text-ui whitespace-nowrap text-muted"><RelativeTime iso={c.first_seen_at} /></td>
    </tr>
  );
}

function ContactItem({ c, link, row, onPrefetch }: ContactProps) {
  const label = contactLabel(c);
  return (
    <Link
      {...link} {...row}
      onFocus={() => (row.onFocus(), onPrefetch())}
      onPointerDown={onPrefetch}
      className={mobileRow}
    >
      <Avatar src={c.avatar_url} label={label} size={40} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-base font-medium">{label}</div>
        {c.name && <div className="truncate text-ui text-muted">{c.email}</div>}
        {c.company && <div className="truncate text-ui text-faint">{companyLabel(c.company)}</div>}
      </div>
      <StageBadge name={c.stage} className="max-w-[36%]" />
    </Link>
  );
}

function ContactCard({ c, link, row, onPrefetch }: ContactProps) {
  const label = contactLabel(c);
  const role = [c.title, c.company && companyLabel(c.company)].filter(Boolean).join(" · ");
  return (
    <Link
      {...link} {...row}
      onFocus={() => (row.onFocus(), onPrefetch())}
      onMouseEnter={onPrefetch}
      className={directoryCard}
    >
      <div className="flex items-start justify-between gap-3">
        <Avatar src={c.avatar_url} label={label} size={48} />
        <StageBadge name={c.stage} />
      </div>
      <strong className="mt-3 truncate text-base font-semibold" title={label}>{label}</strong>
      <p className="truncate text-ui text-muted" title={role}>{role || c.location || <RelativeTime iso={c.first_seen_at} />}</p>
      <div className="mt-4 flex items-center gap-2 border-t border-line pt-3 text-ui text-muted">
        {c.name ? <><Icon name="mail" className="size-3.5 text-faint" /><span className="truncate" title={c.email}>{c.email}</span></> : <><Icon name="clock" className="size-3.5 text-faint" />Last seen <RelativeTime iso={c.last_seen_at} /></>}
      </div>
    </Link>
  );
}

function Toolbar({ filters, setFilter, searchRef, onClear, busy, view, providers }: {
  filters: Filters;
  setFilter: (p: Partial<Record<keyof Filters, string>>) => void;
  searchRef: RefObject<HTMLInputElement | null>;
  onClear: () => void;
  busy: boolean;
  view: ReturnType<typeof useDirectoryView>;
  providers?: ProviderStatus[];
}) {
  const stages = useStages();
  const tags = useTags();
  const active = activeFilters(filters);
  const [expanded, setExpanded] = useState(active > 0);
  useEffect(() => {
    if (active) setExpanded(true);
  }, [filters.stage, filters.tag, active]);

  const select = cx(selectClass, "w-full text-ui max-md:h-10 max-md:pl-2 max-md:pr-5");
  return (
    <DirectoryToolbar
      directory="Contacts" searchRef={searchRef} query={filters.q} onSearch={(q) => setFilter({ q })} busy={busy} view={view}
      filters={expanded && (
        <div id="contact-filters" className="mt-3 grid max-h-[40dvh] grid-cols-2 gap-2 overflow-y-auto rounded-surface border border-line bg-header p-3 md:grid-cols-4">
          <select aria-label="Stage" className={select} value={filters.stage} onChange={(e) => setFilter({ stage: e.target.value })}>
            <option value="">All stages</option>
            {filters.stage && !stages.data?.includes(filters.stage) && <option value={filters.stage}>{stageLabel(filters.stage)}</option>}
            {stages.data?.map((s) => <option key={s} value={s}>{stageLabel(s, stages.data)}</option>)}
          </select>
          <select aria-label="Tag" className={select} value={filters.tag} onChange={(e) => setFilter({ tag: e.target.value })}>
            <option value="">All tags</option>
            {filters.tag && !tags.data?.some((t) => t.tag === filters.tag) && <option value={filters.tag}>{filters.tag}</option>}
            {tags.data?.map(({ tag, count }) => <option key={tag} value={tag}>{tag} ({count})</option>)}
          </select>
          <select aria-label="Source" className={select} value={filters.provider} onChange={(e) => setFilter({ provider: e.target.value })}>
            <option value="">All sources</option>
            {filters.provider && !providers?.some((p) => p.name === filters.provider) && <option value={filters.provider}>{filters.provider}</option>}
            {providers?.map((p) => <option key={p.name} value={p.name}>{p.title}</option>)}
          </select>
          <select aria-label="Signed up" className={select} value={filters.signed} onChange={(e) => setFilter({ signed: e.target.value, after: "", before: "" })}>
            {Object.entries(ranges).map(([k, r]) => <option key={k} value={k}>{r.label}</option>)}
          </select>
          {filters.signed === "custom" && (
            <div className="col-span-2 grid min-w-0 gap-2 text-ui text-muted min-[480px]:grid-cols-2 md:col-span-3 xl:col-span-2">
              <label className="flex items-center gap-2">
                <span className="w-9">From</span>
                <input type="date" aria-label="From date" className={cx(inputClass, "px-2")} value={filters.after} onChange={(e) => setFilter({ after: e.target.value })} />
              </label>
              <label className="flex items-center gap-2">
                <span className="w-9">To</span>
                <input type="date" aria-label="To date" className={cx(inputClass, "px-2")} value={filters.before} onChange={(e) => setFilter({ before: e.target.value })} />
              </label>
            </div>
          )}
          {filters.company != null && <CompanyChip id={filters.company} onRemove={() => setFilter({ company: "" })} />}
        </div>
      )}
    >
      <Button onClick={() => setExpanded(!expanded)} aria-expanded={expanded} aria-controls={expanded ? "contact-filters" : undefined} className="px-3 text-ui max-md:h-10">
        <Icon name="filter" />
        Filters
        {active > 0 && <span className="grid size-[18px] place-items-center rounded-full bg-primary text-2xs text-primary-fg">{active}</span>}
      </Button>
      {isFiltered(filters) && (
        <Button variant="ghost" size="sm" aria-label="Clear filters" title="Clear filters" className="max-md:w-8 max-md:px-0" onClick={() => { onClear(); setExpanded(false); }}>
          <Icon name="x" className="size-3.5" />
          <span className="hidden md:inline">Clear</span>
        </Button>
      )}
    </DirectoryToolbar>
  );
}

function CompanyChip({ id, onRemove }: { id: CompanyID; onRemove: () => void }) {
  const company = useQuery({ queryKey: keys.company(id), queryFn: () => api.companies.get(id) });
  return (
    <span className="col-span-2 inline-flex h-8 min-w-0 items-center gap-1 rounded-control border border-line-strong bg-subtle pr-1 pl-2.5 text-sm md:col-span-1">
      <Icon name="building" className="size-3.5 text-muted" />
      <span className="min-w-0 flex-1 truncate">{company.data ? companyLabel(company.data) : "Company"}</span>
      <Button size="sm" variant="ghost" aria-label="Remove company filter" onClick={onRemove} className="h-6 w-6 px-0">
        <Icon name="x" className="size-3.5" />
      </Button>
    </span>
  );
}
