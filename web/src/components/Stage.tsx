import { cx, labelClass, selectClass } from "../ui";

// Preserve the configured names and casing of custom stages.
const stages = {
  new: { title: "New", tone: "bg-info-soft text-info", mark: <circle cx="8" cy="8" r="5.7" strokeDasharray="2 2.47" /> },
  qualified: { title: "Qualified", tone: "bg-warn-soft text-warn", mark: <><circle cx="8" cy="8" r="5.7" /><path fill="currentColor" stroke="none" d="M8 4.2a3.8 3.8 0 1 1 0 7.6Z" /></> },
  customer: { title: "Customer", tone: "bg-success-soft text-success", mark: <><circle cx="8" cy="8" r="5.7" /><path d="m5.4 8 1.7 1.7 3.5-3.5" /></> },
  churned: { title: "Churned", tone: "bg-subtle text-muted", mark: <><circle cx="8" cy="8" r="5.7" /><path d="M6 6l4 4m0-4-4 4" /></> },
};

function appearance(name: string) {
  if (Object.hasOwn(stages, name)) return stages[name as keyof typeof stages];
  return { title: name || "No stage", tone: "bg-subtle text-muted", mark: <circle cx="8" cy="8" r="5.7" /> };
}

export function stageLabel(name: string, options?: string[]) {
  const { title } = appearance(name);
  // "New" and "new" can both exist. Keep the two options distinguishable.
  return options?.includes(title) ? name : title;
}

export function StageIcon({ name, className }: { name: string; className?: string }) {
  const { tone, mark } = appearance(name);
  return (
    <svg viewBox="0 0 16 16" className={cx("size-4 shrink-0 bg-transparent!", tone, className)} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {mark}
    </svg>
  );
}

export function StageBadge({ name, className = "max-w-full" }: { name: string; className?: string }) {
  const { title, tone } = appearance(name);
  return (
    <span title={title} className={cx("inline-flex h-6 min-w-0 items-center gap-1 rounded-full pr-2.5 pl-1.5 align-middle text-xs font-medium", tone, className)}>
      <StageIcon name={name} className="size-3.5" />
      <span className="truncate">{title}</span>
    </span>
  );
}

export function StageSelect({ value, options, onChange, emptyLabel, disabled, showLabel }: {
  value: string;
  options: string[] | undefined;
  onChange: (v: string) => void;
  emptyLabel?: string;
  disabled?: boolean;
  showLabel?: boolean;
}) {
  return (
    <label className={showLabel ? "block" : "max-w-full"}>
      <span className={showLabel ? labelClass : "sr-only"}>Stage</span>
      <span className="relative flex max-w-full items-center">
        <StageIcon name={value} className="pointer-events-none absolute left-2.5" />
        <select className={cx(selectClass, "max-w-full pl-8", showLabel ? "w-full" : "text-ui font-medium")} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
          {emptyLabel && <option value="">{emptyLabel}</option>}
          {value && !options?.includes(value) && <option value={value}>{stageLabel(value)}</option>}
          {options?.map((s) => <option key={s} value={s}>{stageLabel(s, options)}</option>)}
        </select>
      </span>
    </label>
  );
}
