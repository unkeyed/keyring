import { useRef, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router";
import { api, type Company, type Status } from "../api";
import { companyLabel, countryName, plural } from "../format";
import { keys, usePrefetch, useStages, useStatus } from "../queries";
import { NewCompanyDialog } from "../components/CreateDialogs";
import { DirectoryHeader, DirectoryToolbar, directoryCard, directoryGrid, mobileRow, useDirectoryRows, useDirectoryView, type DirectoryRow } from "../components/Directory";
import { StageBadge, stageLabel } from "../components/Stage";
import { Button, CompanyLogo, cx, EmptyState, EnrichmentBadge, ErrorNote, Icon, ListSkeleton, selectClass, useWide } from "../ui";

export function Companies() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const stage = params.get("stage") ?? "";
  const stages = useStages();
  /** Writes q and stage to the URL, dropping empty ones. */
  const setQuery = (next: { q?: string; stage?: string }) => {
    const v = { q, stage, ...next };
    setParams(Object.fromEntries(Object.entries(v).filter(([, x]) => x)), { replace: true });
  };
  const [creating, setCreating] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const prefetch = usePrefetch();
  const status = useStatus();
  const wide = useWide();

  const list = useInfiniteQuery({
    queryKey: [...keys.companies, q, stage],
    queryFn: ({ pageParam }) => api.companies.search({ q: q.trim() || undefined, stage: stage || undefined, cursor: pageParam, limit: 50 }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.next_cursor || undefined,
    placeholderData: (prev) => prev,
  });
  const rows = list.data?.pages.flatMap((p) => p.items ?? []) ?? [];
  const stale = list.isPlaceholderData;
  const navigation = useDirectoryRows({
    rows,
    ready: list.isSuccess && !stale,
    listRef,
    searchRef,
    onNew: () => setCreating(true),
    onNearEnd: () => list.hasNextPage && !list.isFetchingNextPage && void list.fetchNextPage(),
  });

  const filtered = !!(q || stage);
  const clear = () => setQuery({ q: "", stage: "" });
  const view = useDirectoryView("Companies");
  const itemProps = (c: Company, i: number) => ({
    c,
    ...navigation(c.id, i),
    onPrefetch: () => prefetch.company(c.id),
  });

  return (
    <>
      <DirectoryHeader
        title="Companies"
        loaded={rows.length}
        total={status.data?.companies}
        filtered={filtered}
        more={list.hasNextPage}
        onNew={() => setCreating(true)}
        shortcuts={filtered || rows.length > 0}
      />
      <NewCompanyDialog open={creating} onClose={() => setCreating(false)} />
      <DirectoryToolbar directory="Companies" searchRef={searchRef} query={q} onSearch={(q) => setQuery({ q })} view={view} busy={stale}>
        <select aria-label="Stage" className={cx(selectClass, "max-w-32 text-ui max-md:h-10 md:max-w-48")} value={stage} onChange={(e) => setQuery({ stage: e.target.value })}>
          <option value="">All stages</option>
          {stage && !stages.data?.includes(stage) && <option value={stage}>{stageLabel(stage)}</option>}
          {stages.data?.map((s) => <option key={s} value={s}>{stageLabel(s, stages.data)}</option>)}
        </select>
        {filtered && (
          <Button variant="ghost" size="sm" aria-label="Clear filters" title="Clear filters" className="max-md:w-8 max-md:px-0" onClick={clear}>
            <Icon name="x" className="size-3.5" />
            <span className="hidden md:inline">Clear</span>
          </Button>
        )}
      </DirectoryToolbar>
      <div ref={listRef} aria-busy={stale || list.isPending} className={cx("relative min-h-0 flex-1 overflow-auto transition-opacity", stale && "opacity-60")}>
        {list.isPending ? (
          <ListSkeleton square />
        ) : list.isError && rows.length === 0 ? (
          <div className="p-5">
            <ErrorNote error={list.error} />
          </div>
        ) : rows.length === 0 ? (
          <div className="mx-auto max-w-md px-4 py-16">
            <EmptyState
              icon={filtered ? "search" : "building"}
              title={filtered ? "No companies match" : "No companies yet"}
              action={filtered ? <Button onClick={clear}>Clear filters</Button> : <Button onClick={() => setCreating(true)}><Icon name="plus" />Add a company</Button>}
            >
              {filtered ? "Try another name, domain or stage." : "When someone signs up with a work email, their company appears here. You can also add one by domain."}
            </EmptyState>
          </div>
        ) : !wide || view.view === "grid" ? (
          <ul aria-label="Companies" data-grid={wide || undefined} className={wide ? directoryGrid : "divide-y divide-line"}>
            {rows.map((c, i) => (
              <li key={c.id} className="min-w-0">
                <CompanyItem {...itemProps(c, i)} grid={wide} status={status.data} />
              </li>
            ))}
          </ul>
        ) : (
          <table className="directory" aria-label="Companies">
            <thead>
              <tr>
                <th scope="col">Company</th>
                <th scope="col" className="w-[20%]">Industry</th>
                <th scope="col" className="hidden w-[13%] min-[1152px]:table-cell">Employees</th>
                <th scope="col" className="w-[17%]">Country</th>
                <th scope="col" className="w-32 xl:w-[15%]">Stage</th>
                <th scope="col" className="w-26">Contacts</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c, i) => (
                <CompanyRow key={c.id} {...itemProps(c, i)} status={status.data} />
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

const dash = <span className="text-faint">—</span>;
type CompanyProps = DirectoryRow & { c: Company; status: Status | undefined; onPrefetch: () => void };

function CompanyRow({ c, link, status, row, onOpen, onPrefetch }: CompanyProps) {
  const label = companyLabel(c);
  return (
    <tr
      {...row}
      onFocus={() => (row.onFocus(), onPrefetch())}
      onMouseEnter={onPrefetch}
      onClick={onOpen}
    >
      <td>
        <div className="flex min-w-0 items-center gap-3">
          <CompanyLogo company={c} size={36} />
          <div className="min-w-0 flex-1">
            <Link {...link} className="block truncate font-medium hover:underline" tabIndex={-1} title={label}>
              {label}
            </Link>
            {c.name && <div className="mt-0.5 truncate text-ui text-muted" title={c.domain}>{c.domain}</div>}
          </div>
          <EnrichmentBadge state={c.enrichment} status={status} compact />
        </div>
      </td>
      <td className="truncate text-muted" title={c.industry}>{c.industry || dash}</td>
      <td className="hidden truncate text-ui text-muted min-[1152px]:table-cell">{c.employee_range || dash}</td>
      <td className="truncate text-ui text-muted">{c.country ? countryName(c.country) : dash}</td>
      <td>{c.stage ? <StageBadge name={c.stage} /> : dash}</td>
      <td className="tabular-nums">{c.contact_count.toLocaleString()}</td>
    </tr>
  );
}

function CompanyItem({ c, link, row, onPrefetch, grid, status }: CompanyProps & { grid: boolean }) {
  const label = companyLabel(c);
  const facts = [c.industry, c.country && countryName(c.country)].filter(Boolean).join(" · ");
  const count = plural(c.contact_count, "contact");
  return (
    <Link
      {...link} {...row}
      onFocus={() => (row.onFocus(), onPrefetch())}
      onPointerDown={onPrefetch}
      onMouseEnter={grid ? onPrefetch : undefined}
      className={grid ? directoryCard : mobileRow}
    >
      <div className={grid ? "flex items-start justify-between gap-2" : "contents"}>
        <CompanyLogo company={c} size={grid ? 44 : 40} />
        {grid && c.stage && <StageBadge name={c.stage} />}
      </div>
      <div className={cx("min-w-0 flex-1", grid && "mt-3")}>
        <div className="truncate text-base font-semibold" title={label}>{label}</div>
        {c.name && <div className="truncate text-ui text-muted">{c.domain}</div>}
        {facts && <div className="truncate text-ui text-faint" title={facts}>{facts}</div>}
      </div>
      <div className={cx("flex items-center justify-between gap-2", grid ? "mt-4 flex-wrap border-t border-line pt-3" : "max-w-[36%] flex-col items-end")}>
        {!grid && c.stage && <StageBadge name={c.stage} />}
        <span className="flex shrink-0 items-center gap-1.5 text-ui text-muted tabular-nums" title={count}>
          <Icon name="users" className="size-3.5 text-faint" />
          {grid ? count : c.contact_count.toLocaleString()}
        </span>
        {grid && <EnrichmentBadge state={c.enrichment} status={status} />}
      </div>
    </Link>
  );
}
