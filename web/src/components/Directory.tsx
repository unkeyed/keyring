import { useEffect, useEffectEvent, useState, type MouseEvent, type ReactNode, type RefObject } from "react";
import { useLocation, useNavigate } from "react-router";
import { Button, cx, Icon, inputClass, Kbd, listShortcuts, PageHeader, ProgressBar, SearchKbd, ShortcutsHelp, useMedia, usePageTitle } from "../ui";
import { useRowNav } from "./RowNav";

type Directory = "Contacts" | "Companies";
type View = "list" | "grid";

// Only remember one row per directory. Use the id because sign-ups can shift its index.
const lastOpened = new Map<string, number>();

export function useDirectoryRows({ rows, ready, ...controls }: {
  rows: { id: number }[];
  ready: boolean;
} & Omit<Parameters<typeof useRowNav>[0], "count" | "onOpen">) {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const destination = (id: number) => ({
    to: `${pathname.replace(/\/$/, "")}/${id}`,
    state: { listSearch: search },
    viewTransition: true,
  });
  const open = (id: number) => {
    lastOpened.set(pathname, id);
    const { to, ...options } = destination(id);
    void navigate(to, options);
  };
  const { select, focusRow, rowProps } = useRowNav({
    ...controls,
    count: rows.length,
    onOpen: (i) => rows[i] && open(rows[i].id),
  });

  useEffect(() => select(0), [search, select]);
  useEffect(() => {
    const id = lastOpened.get(pathname);
    if (id == null || !ready) return;
    lastOpened.delete(pathname);
    const index = rows.findIndex((r) => r.id === id);
    if (index >= 0) focusRow(index);
  }, [pathname, ready, rows, focusRow]);

  return (id: number, i: number) => ({
    row: rowProps(i),
    onOpen: () => open(id),
    link: {
      ...destination(id),
      onClick: (e: MouseEvent<HTMLAnchorElement>) => {
        e.stopPropagation();
        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) lastOpened.set(pathname, id);
      },
    },
  });
}

export type DirectoryRow = ReturnType<ReturnType<typeof useDirectoryRows>>;

export function useDirectoryView(directory: Directory) {
  const key = `keyring-${directory.toLowerCase()}-view`;
  const [view, setView] = useState<View>(() => {
    try {
      return localStorage.getItem(key) === "grid" ? "grid" : "list";
    } catch {
      return "list";
    }
  });
  const change = (v: View) => {
    setView(v);
    try {
      localStorage.setItem(key, v);
    } catch {
      // Private browsing may only allow the preference to last until navigation.
    }
  };
  return { view, change };
}

export function DirectoryHeader({ title, loaded, total, filtered, more, onNew, shortcuts }: {
  title: Directory;
  loaded: number;
  total?: number;
  filtered: boolean;
  more?: boolean;
  onNew: () => void;
  shortcuts: boolean;
}) {
  usePageTitle(title);
  const noun = title === "Contacts" ? "contact" : "company";
  const action = `New ${noun}`;
  const compact = useMedia("(max-width: 25rem)");
  // The last page knows the exact count, even when a sign-up arrived since /status was cached.
  const useTotal = !filtered && more && total != null && total > loaded;
  const count = useTotal ? total : (filtered || loaded ? loaded : undefined);
  return (
    <PageHeader title={
      <span className="flex items-center gap-1.5 sm:gap-2.5">
        {title}
        {count != null && (
          <span className="rounded-[7px] bg-subtle px-1.5 py-0.5 text-xs font-medium tracking-normal text-muted tabular-nums sm:px-2 sm:text-ui" title={count.toLocaleString()} aria-live="polite">
            {compact && count >= 1000 ? count.toLocaleString("en", { notation: "compact", maximumFractionDigits: 0 }) : count.toLocaleString()}{more && !useTotal && "+"}
          </span>
        )}
      </span>
    }>
      {shortcuts && <ShortcutsHelp shortcuts={listShortcuts(noun)} />}
      <Button variant="primary" onClick={onNew} aria-keyshortcuts="n" title={`${action} (n)`} className="max-md:px-2.5">
        <Icon name="plus" className="size-[17px]" />
        <span>New<span className="max-sm:sr-only"> {noun}</span></span>
        <span aria-hidden="true" className="ml-1 hidden items-center md:flex"><Kbd inverse>N</Kbd></span>
      </Button>
    </PageHeader>
  );
}

export function DirectoryToolbar({ directory, searchRef, query, onSearch, view, busy, children, filters }: {
  directory: Directory;
  searchRef: RefObject<HTMLInputElement | null>;
  query: string;
  onSearch: (q: string) => void;
  view: ReturnType<typeof useDirectoryView>;
  busy: boolean;
  children: ReactNode;
  filters?: ReactNode;
}) {
  const [draft, setDraft] = useState(query);
  const compact = useMedia("(max-width: 30rem)");
  const search = useEffectEvent(onSearch);
  useEffect(() => setDraft(query), [query]);
  useEffect(() => {
    if (draft === query) return;
    const timer = window.setTimeout(() => search(draft), 200);
    return () => window.clearTimeout(timer);
  }, [draft, query]);

  return (
    <div className="relative z-20 shrink-0 border-b border-line px-4 pb-4 md:px-7 md:pb-5">
      <div className="flex items-center gap-2.5">
        <div className="relative flex min-w-0 flex-1 items-center md:max-w-76">
          <Icon name="search" className="pointer-events-none absolute left-3 size-[17px] text-faint" />
          <input
            ref={searchRef}
            type="search"
            aria-label={`Search ${directory.toLowerCase()}`}
            placeholder={compact ? "Search" : directory === "Contacts" ? "Search contacts" : "Search name or domain"}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              // Never open a stale result while the query is still being entered or fetched.
              if ((e.key === "Enter" || e.key === "ArrowDown") && (draft !== query || busy) && !e.nativeEvent.isComposing) {
                e.preventDefault();
                if (draft !== query) onSearch(draft);
              }
            }}
            className={cx(inputClass, "peer bg-header pl-9 focus:bg-surface max-md:h-10")}
          />
          <SearchKbd />
        </div>
        {children}
        <div role="group" aria-label="Layout" className="ml-auto hidden h-9 shrink-0 items-stretch rounded-control border border-line bg-header p-0.5 md:flex">
          {(["list", "grid"] as const).map((mode) => {
            const label = mode === "list" ? "List view" : "Grid view";
            return (
              <button
                key={mode}
                type="button"
                aria-label={label}
                title={label}
                aria-pressed={mode === view.view}
                onClick={() => view.change(mode)}
                className={cx("grid w-9 place-items-center rounded-inner border transition-colors", mode === view.view ? "border-line bg-surface text-fg shadow-raised dark:bg-subtle-strong" : "border-transparent text-faint hover:text-fg")}
              >
                <Icon name={mode} />
              </button>
            );
          })}
        </div>
      </div>
      {filters}
      <ProgressBar active={busy} />
    </div>
  );
}

export const directoryGrid = "grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-4 p-6 md:px-7";
export const directoryCard = "flex h-full min-w-0 flex-col rounded-surface border border-line bg-surface p-4 shadow-raised transition-[border-color,box-shadow] hover:border-line-hover hover:shadow-md focus-visible:border-ring";
export const mobileRow = "flex min-h-20 items-center gap-3 px-4 py-3 transition-colors outline-none focus-visible:bg-accent-soft active:bg-subtle";
