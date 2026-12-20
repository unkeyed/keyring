import { useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import { useStages, useTags } from "../queries";
import { cx, Icon, useMedia } from "../ui";
import { StageIcon, stageLabel } from "./Stage";

export function ContactViews({ onNavigate }: { onNavigate?: () => void }) {
  const stages = useStages();
  const tags = useTags();
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const [all, setAll] = useState(false);
  const previewSize = useMedia("(max-height: 54rem)") ? 3 : 5;

  const link = (filter: "stage" | "tag", value: string) => {
    const active = pathname === "/contacts" && params.get(filter) === value;
    return {
      to: { pathname: "/contacts", search: new URLSearchParams({ [filter]: value }).toString() },
      onClick: onNavigate,
      title: value,
      "aria-current": active ? "page" as const : undefined,
      className: cx("flex min-h-8 items-center gap-2.5 rounded-control px-3 py-1.5 text-ui transition-colors pointer-coarse:min-h-10", active ? "bg-subtle-strong font-medium text-fg" : "text-muted hover:bg-subtle hover:text-fg"),
    };
  };

  return (
    <>
      {stages.data && stages.data.length > 0 && (
        <nav aria-label="Contact stages" className="mt-5 space-y-0.5 md:mt-7">
          <h2 className="mb-2 px-3 text-xs font-medium text-faint">Contact stages</h2>
          {stages.data.map((stage) => (
            <Link key={stage} {...link("stage", stage)}>
              <StageIcon name={stage} />
              <span className="truncate">{stageLabel(stage, stages.data)}</span>
            </Link>
          ))}
        </nav>
      )}
      {tags.data && tags.data.length > 0 && (
        <nav aria-label="Tags" className="mt-4 space-y-0.5 md:mt-6">
          <h2 className="mb-2 px-3 text-xs font-medium text-faint">Tags</h2>
          {tags.data.slice(0, all ? undefined : previewSize).map(({ tag, count }) => (
            <Link key={tag} {...link("tag", tag)}>
              <Icon name="hash" className="size-4 text-faint" />
              <span className="min-w-0 flex-1 truncate">{tag}</span>
              <span className="text-xs text-faint tabular-nums">{count.toLocaleString()}</span>
            </Link>
          ))}
          {tags.data.length > previewSize && (
            <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="flex h-8 w-full items-center gap-2.5 rounded-control px-3 text-ui text-faint hover:bg-subtle hover:text-fg pointer-coarse:h-10">
              <Icon name={all ? "up" : "down"} />
              {all ? "Show fewer" : `Show all ${tags.data.length}`}
            </button>
          )}
        </nav>
      )}
    </>
  );
}
