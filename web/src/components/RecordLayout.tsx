import { useState, type ReactNode } from "react";
import { useLocation } from "react-router";
import { cx, Icon, Skeleton, useEscapeTo } from "../ui";

/** Return to the same filtered list, even with Escape or a breadcrumb. */
export function useRecordList(path: "/contacts" | "/companies") {
  const search = useLocation().state?.listSearch;
  const to = typeof search === "string" && search.startsWith("?") ? path + search : path;
  useEscapeTo(to);
  return to;
}

/** The two columns become switchable panels under the identity on narrower screens. */
export function RecordLayout({ head, details, children }: { head: ReactNode; details: ReactNode; children: ReactNode }) {
  const [showDetails, setShowDetails] = useState(false);
  const column = "mx-auto w-full max-w-[51rem] px-4 sm:px-7 xl:px-10";
  return (
    <div className="relative min-h-0 flex-1 overflow-auto lg:flex lg:overflow-hidden">
      <div className="relative lg:min-w-0 lg:flex-1 lg:overflow-auto">
        <div className={cx(column, "pt-6 md:pt-8")}>{head}</div>
        <div role="group" aria-label="Record sections" className="mx-4 mt-6 flex rounded-control border border-line bg-header p-0.5 sm:mx-7 lg:hidden">
          {["Overview", "Details"].map((name) => {
            const selected = showDetails === (name === "Details");
            return (
              <button
                type="button" key={name}
                aria-pressed={selected}
                aria-controls={name === "Details" ? "record-details" : "record-overview"}
                className={cx("flex h-9 flex-1 items-center justify-center gap-2 rounded-inner border text-ui font-medium transition-colors pointer-coarse:h-10", selected ? "border-line bg-surface shadow-raised" : "border-transparent text-muted")}
                onClick={() => setShowDetails(name === "Details")}
              >
                <Icon name={name === "Details" ? "list" : "layers"} className="size-3.5" />{name}
              </button>
            );
          })}
        </div>
        <div id="record-overview" className={cx(column, "pt-6 pb-12 lg:pt-8", showDetails && "hidden lg:block")}>{children}</div>
      </div>
      <aside id="record-details" aria-label="Record details" className={cx("relative px-4 pt-5 pb-12 sm:px-7 lg:w-80 lg:shrink-0 lg:overflow-auto lg:border-l lg:border-line lg:bg-header lg:px-5 lg:pt-7 xl:w-96 xl:px-6 2xl:w-[26rem]", !showDetails && "hidden lg:block")}>
        {details}
      </aside>
    </div>
  );
}

export function SectionTitle({ children, className }: { children: ReactNode; className?: string }) {
  return <h3 className={cx("mb-3 flex items-center gap-2 text-base font-semibold tracking-[-0.02em]", className)}>{children}</h3>;
}

/** A record page's shape while a link opened cold loads, so the page settles in place. */
export function RecordSkeleton({ square }: { square?: boolean }) {
  return (
    <RecordLayout
      head={
        <div role="status" aria-label="Loading" className="flex items-start gap-4">
          <Skeleton className={cx("size-16 shrink-0", square ? "rounded-control" : "rounded-full")} />
          <div className="min-w-0 flex-1 space-y-2 pt-1">
            <Skeleton className="h-5 w-56 max-w-full" />
            <Skeleton className="h-3.5 w-40 max-w-full" />
          </div>
        </div>
      }
      details={
        <div className="space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-4" />
          ))}
        </div>
      }
    >
      <Skeleton className="h-20" />
    </RecordLayout>
  );
}
