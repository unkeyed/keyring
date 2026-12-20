import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router";
import { api, ApiError, parseID, type Company, type CompanyDetail, type CompanyField, type CompanyID } from "../api";
import { companyLabel, contactLabel, countryName, plural } from "../format";
import { keys, useCompany, usePrefetch, useStages, useStatus } from "../queries";
import { DeleteDialog } from "../components/DeleteDialog";
import { EditableField } from "../components/EditableField";
import { LinkList, shortURL } from "../components/Links";
import { RecordLayout, RecordSkeleton, SectionTitle, useRecordList } from "../components/RecordLayout";
import { StageBadge, StageSelect } from "../components/Stage";
import { Timeline } from "../components/Timeline";
import { useToast } from "../components/Toaster";
import { NotFound } from "../Layout";
import { Avatar, Badge, Button, CompanyLogo, Crumbs, cx, EnrichmentBadge, errorMessage, ErrorNote, Icon, PageHeader, RelativeTime, Skeleton } from "../ui";

const missing = { title: "Company not found", body: "The link may be wrong, or the company was removed.", parent: { label: "Companies", to: "/companies" } };

export function CompanyPage() {
  const id = parseID<CompanyID>(useParams().id);
  return id ? <CompanyView key={id} id={id} /> : <NotFound {...missing} />;
}

const fields: { field: CompanyField; label: string; multiline?: boolean; href?: boolean; format?: (v: string) => string; editPlaceholder?: string; clamp?: boolean }[] = [
  { field: "name", label: "Name" },
  { field: "tagline", label: "Tagline" },
  { field: "description", label: "Description", multiline: true, clamp: true },
  { field: "industry", label: "Industry" },
  { field: "employee_range", label: "Employees", editPlaceholder: "Like 51-200" },
  { field: "headquarters", label: "HQ", editPlaceholder: "City, region" },
  { field: "country", label: "Country", format: countryName, editPlaceholder: "Two-letter code, like PT" },
  { field: "linkedin_url", label: "LinkedIn", href: true, format: shortURL },
];

function CompanyView({ id }: { id: CompanyID }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const toast = useToast();
  const prefetch = usePrefetch();
  const company = useCompany(id);
  const status = useStatus();
  const stages = useStages();
  const [deleting, setDeleting] = useState(false);
  const list = useRecordList("/companies");

  const settle = (c: Company) => {
    qc.setQueryData<CompanyDetail>(keys.company(id), (d) => d && { ...d, ...c });
    void qc.invalidateQueries({ queryKey: keys.company(id) });
    void qc.invalidateQueries({ queryKey: keys.companies });
  };
  // A stage change moves the company's contacts too, so the people list and
  // every contact view refetch once it lands.
  const setStage = useMutation({
    mutationFn: (stage: string) => api.companies.update(id, { stage }),
    onSuccess: (co, stage) => {
      settle(co);
      void qc.invalidateQueries({ queryKey: keys.contacts });
      void qc.invalidateQueries({ queryKey: ["contact"] });
      void qc.invalidateQueries({ queryKey: keys.stages });
      const who = co.contact_count === 0 ? "" : co.contact_count === 1 ? " and its contact" : ` and its ${plural(co.contact_count, "contact")}`;
      toast(stage ? `Moved ${companyLabel(co)}${who} to ${stage}` : `Cleared the stage of ${companyLabel(co)}; its contacts keep theirs`);
    },
    onError: (err) => toast(`Couldn't change the stage: ${errorMessage(err)}`, "error"),
  });
  const enrich = useMutation({
    mutationFn: () => api.companies.enrich(id),
    onSuccess: () => toast("Re-enrichment queued"),
    onSettled: () => qc.invalidateQueries({ queryKey: keys.company(id) }),
  });
  const remove = useMutation({
    mutationFn: () => api.companies.delete(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: keys.companies });
      void qc.invalidateQueries({ queryKey: keys.contacts });
      void qc.invalidateQueries({ queryKey: ["contact"] });
      void qc.invalidateQueries({ queryKey: keys.status });
      toast(`Deleted ${company.data ? companyLabel(company.data) : "the company"}`);
      void navigate(list, { replace: true, viewTransition: true });
    },
  });

  if (company.isPending) {
    return (
      <>
        <PageHeader compact title={<Crumbs parent="Companies" to={list} current="" />} />
        <RecordSkeleton square />
      </>
    );
  }
  if (company.isError) {
    return company.error instanceof ApiError && company.error.status === 404 ? (
      <NotFound {...missing} />
    ) : (
      <div className="p-5">
        <ErrorNote error={company.error} />
      </div>
    );
  }

  const c = company.data;
  const loading = company.isPlaceholderData;
  const label = companyLabel(c);
  const pinned = new Set(c.manual_fields ?? []);
  const contacts = c.contacts ?? [];
  const place = [c.headquarters, c.country && countryName(c.country)].filter(Boolean).join(", ");
  const segments = c.segments ?? [];
  const canEnrich = status.data?.enrichment_enabled && !status.data.enrichment_halt;

  return (
    <>
      <PageHeader compact title={<Crumbs parent="Companies" to={list} current={label} />}>
        {canEnrich && (
          <Button size="sm" onClick={() => enrich.mutate()} disabled={enrich.isPending || c.enrichment === "running"} title="Look this company up on context.dev again" aria-label="Re-enrich">
            <Icon name="refresh" className={cx("size-3.5", enrich.isPending && "animate-spin")} />
            <span className="hidden sm:inline">Re-enrich</span>
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={() => setDeleting(true)} aria-label="Delete company" title="Delete company" className="w-7 px-0 hover:text-danger">
          <Icon name="trash" className="size-3.5" />
        </Button>
      </PageHeader>

      <RecordLayout
        head={
          <>
            <div className="flex items-start gap-4">
              <CompanyLogo company={c} size={64} />
              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-semibold [overflow-wrap:anywhere] md:text-2xl" title={label}>
                  {label}
                </h2>
                {c.tagline && (
                  <EditableField
                    bare
                    label="Tagline"
                    value={c.tagline}
                    pinned={pinned.has("tagline")}
                    onSave={async (v) => settle(await api.companies.update(id, { tagline: v }))}
                    onReset={async () => settle(await api.companies.resetField(id, "tagline"))}
                  />
                )}
                <a href={`https://${c.domain}`} target="_blank" rel="noreferrer noopener" className="mt-1 inline-flex max-w-full items-center gap-1.5 text-ui text-muted hover:text-fg">
                  <Icon name="globe" className="size-3.5" />
                  <span className="truncate">{c.domain}</span>
                  <Icon name="external" className="size-3" />
                </a>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
              <StageSelect
                emptyLabel="No stage"
                value={setStage.isPending ? setStage.variables : (c.stage ?? "")}
                options={stages.data}
                disabled={setStage.isPending}
                onChange={(value) => setStage.mutate(value)}
              />
              <span className="flex-[1_1_14rem] text-xs leading-4.5 text-muted">
                {c.contact_count > 0
                  ? `Setting a stage also moves ${plural(c.contact_count, "contact")}. New contacts start in that stage.`
                  : "New contacts at this company start in the stage you choose."}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-1.5 empty:hidden">
              <EnrichmentBadge state={c.enrichment} status={status.data} />
              {segments.filter((s) => s !== c.industry).map((s) => (
                <Badge key={s} title={s}>
                  <span className="truncate">{s}</span>
                </Badge>
              ))}
            </div>
            <div className="mt-3 empty:hidden">
              <ErrorNote error={enrich.error} />
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-surface border border-line bg-header px-4 py-3.5 text-ui text-muted [overflow-wrap:anywhere] empty:hidden [&>span]:flex [&>span]:items-center [&>span]:gap-2">
              {c.industry && <span><Icon name="briefcase" />{c.industry}</span>}
              {c.employee_range && <span><Icon name="users" />{c.employee_range} employees</span>}
              {place && <span><Icon name="location" />{place}</span>}
              {c.stock && <span>{c.stock}</span>}
            </div>
          </>
        }
        details={
          <>
            <SectionTitle>Details</SectionTitle>
            {fields
              .filter((f) => !(f.field === "tagline" && c.tagline))
              .map((f) => (
              <EditableField
                key={f.field}
                label={f.label}
                value={c[f.field]}
                pinned={pinned.has(f.field)}
                multiline={f.multiline}
                href={f.href}
                format={f.format}
                clamp={f.clamp}
                editPlaceholder={f.editPlaceholder}
                onSave={async (v) => settle(await api.companies.update(id, { [f.field]: v }))}
                onReset={async () => settle(await api.companies.resetField(id, f.field))}
              />
            ))}
            <Links company={c} />
          </>
        }
      >
        <section>
          <div className="mb-3 flex items-center justify-between gap-3">
            <SectionTitle className="mb-0!">
              People {contacts.length > 0 && <span className="text-ui font-normal text-faint tabular-nums">{c.contact_count.toLocaleString()}</span>}
            </SectionTitle>
            {c.contact_count > 0 && (
              <Link to={`/contacts?company=${c.id}`} className="flex items-center gap-1 text-ui text-muted underline-offset-2 hover:text-fg hover:underline">
                View in Contacts <Icon name="arrowRight" className="size-3.5" />
              </Link>
            )}
          </div>
          {loading ? (
            <Skeleton className="h-24" />
          ) : contacts.length === 0 ? (
            <p className="text-sm text-faint">No contacts at this company.</p>
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-surface border border-line bg-surface">
              {contacts.map((p) => (
                <li key={p.id}>
                  <Link
                    to={`/contacts/${p.id}`}
                    onMouseEnter={() => prefetch.contact(p.id)}
                    onFocus={() => prefetch.contact(p.id)}
                    className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-header"
                  >
                    <Avatar src={p.avatar_url} label={contactLabel(p)} size={36} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{contactLabel(p)}</span>
                      <span className="block truncate text-ui text-muted">{p.title || p.email}</span>
                    </span>
                    <StageBadge name={p.stage} className="max-w-[35%]" />
                    <RelativeTime iso={p.first_seen_at} className="hidden w-24 shrink-0 text-right text-xs whitespace-nowrap text-faint sm:block lg:max-xl:hidden" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="mt-9">
          <SectionTitle>Activity</SectionTitle>
          {loading ? <Skeleton className="h-24" /> : <Timeline items={c.activity ?? []} showContact />}
        </section>
      </RecordLayout>
      <DeleteDialog
        open={deleting}
        onClose={() => setDeleting(false)}
        title={`Delete ${label}?`}
        action="Delete company"
        onConfirm={() => remove.mutate()}
        pending={remove.isPending}
        error={remove.error}
      >
        {c.contact_count > 0 ? `Its ${plural(c.contact_count, "contact")} stay, without a company.` : "No contacts are linked to it."}
      </DeleteDialog>
    </>
  );
}

function Links({ company: c }: { company: Company }) {
  const links = { ...c.socials, ...c.links };
  if (!Object.values(links).some(Boolean)) return null;
  return (
    <>
      <SectionTitle className="mt-6 border-t border-line pt-5">Links</SectionTitle>
      <LinkList links={links} />
    </>
  );
}
