import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type Stage } from "../../api";
import { keys, useStages } from "../../queries";
import { StageIcon } from "../../components/Stage";
import { Button, Card, ErrorNote, Icon, inputClass, Spinner } from "../../ui";
import { SettingsHeader } from "./Settings";

/** A row remembers the name it was loaded with, so a rename can carry contacts along. */
interface Row {
  key: number;
  original: Stage | null;
  name: string;
}

let nextKey = 0;
const toRows = (stages: Stage[]): Row[] => stages.map((s) => ({ key: nextKey++, original: s, name: s }));

export function Stages() {
  const stages = useStages();
  if (stages.isPending) return <Spinner />;
  if (stages.isError) return <ErrorNote error={stages.error} />;
  return <Editor key={stages.dataUpdatedAt} initial={stages.data} />;
}

function Editor({ initial }: { initial: Stage[] }) {
  const qc = useQueryClient();
  const [rows, setRows] = useState(() => toRows(initial));
  const [draft, setDraft] = useState("");

  const names = rows.map((r) => r.name.trim());
  const dirty = names.join("\n") !== initial.join("\n");
  const duplicate = names.find((n, i) => names.indexOf(n) !== i);
  const blank = names.some((n) => !n);

  const save = useMutation({
    mutationFn: () => {
      const renames: Record<Stage, Stage> = {};
      for (const r of rows) if (r.original && r.original !== r.name.trim()) renames[r.original] = r.name.trim();
      return api.stages.set(names, renames);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: keys.contacts });
      void qc.invalidateQueries({ queryKey: keys.companies });
      void qc.invalidateQueries({ queryKey: ["contact"] });
      void qc.invalidateQueries({ queryKey: ["company"] });
      return qc.invalidateQueries({ queryKey: keys.stages });
    },
  });

  const move = (i: number, by: number) => {
    const next = [...rows];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    setRows(next);
  };
  const add = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    setRows([...rows, { key: nextKey++, original: null, name: draft.trim() }]);
    setDraft("");
  };

  return (
    <>
      <SettingsHeader title="Stages">
        Set the order of your contact stages. Renaming a stage updates every contact in it.
      </SettingsHeader>
      <Card>
        <ol aria-label="Stages">
          {rows.map((r, i) => (
            <li key={r.key} className="flex items-center gap-1.5 border-b border-line px-3 py-3 last:border-0 max-[360px]:gap-0.5 sm:gap-3 sm:px-4">
              <StageIcon name={r.name.trim()} />
              <div className="min-w-0 flex-1">
                <input
                  aria-label={`Stage ${i + 1} name`}
                  value={r.name}
                  onChange={(e) => setRows(rows.map((x) => (x.key === r.key ? { ...x, name: e.target.value } : x)))}
                  className={inputClass}
                />
                {r.original && r.original !== r.name.trim() && <div className="mt-1 truncate px-1 text-xs text-faint">was {r.original}</div>}
              </div>
              <Button size="sm" variant="ghost" aria-label={`Move ${r.name} up`} disabled={i === 0} onClick={() => move(i, -1)} className="w-7 px-0">
                <Icon name="up" className="size-3.5" />
              </Button>
              <Button size="sm" variant="ghost" aria-label={`Move ${r.name} down`} disabled={i === rows.length - 1} onClick={() => move(i, 1)} className="w-7 px-0">
                <Icon name="down" className="size-3.5" />
              </Button>
              <Button size="sm" variant="ghost" aria-label={`Remove ${r.name}`} disabled={rows.length === 1} onClick={() => setRows(rows.filter((x) => x.key !== r.key))} className="w-7 px-0">
                <Icon name="trash" className="size-3.5" />
              </Button>
            </li>
          ))}
        </ol>
        <form onSubmit={add} className="flex items-center gap-1.5 rounded-b-surface border-t border-line bg-header px-3 py-3 sm:gap-3 sm:px-4">
          <Icon name="plus" className="size-4 text-muted" />
          <input aria-label="New stage" placeholder="Add a stage" value={draft} onChange={(e) => setDraft(e.target.value)} className={inputClass} />
          <Button type="submit" size="md" disabled={!draft.trim()}>
            Add
          </Button>
        </form>
      </Card>
      <div className="mt-5 space-y-3">
        {duplicate && <p className="text-xs text-danger">“{duplicate}” is listed twice.</p>}
        <ErrorNote error={save.error} />
        <div className="flex gap-2">
          <Button variant="primary" disabled={!dirty || !!duplicate || blank || save.isPending} onClick={() => save.mutate()}>
            {save.isPending ? "Saving…" : "Save stages"}
          </Button>
          {dirty && (
            <Button variant="ghost" onClick={() => setRows(toRows(initial))}>
              Discard changes
            </Button>
          )}
        </div>
        <p className="text-ui text-muted">Move all contacts and companies out of a stage before removing it.</p>
      </div>
    </>
  );
}
