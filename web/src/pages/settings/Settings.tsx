import { lazy, Suspense, type ReactNode } from "react";
import { Navigate, NavLink, Outlet, useLocation, useNavigate, useOutletContext, type RouteObject } from "react-router";
import { cx, Icon, PageHeader, PageSpinner, selectClass, usePageTitle, type IconName } from "../../ui";
import { ReauthProvider } from "./Reauth";

export const settingsSections = [
  { path: "account", label: "Account", icon: "person", Page: lazy(() => import("./Account").then((m) => ({ default: m.Account }))) },
  { path: "team", label: "Team", icon: "users", Page: lazy(() => import("./Team").then((m) => ({ default: m.Team }))) },
  { path: "stages", label: "Stages", icon: "layers", Page: lazy(() => import("./Stages").then((m) => ({ default: m.Stages }))) },
  { path: "providers", label: "Providers", icon: "plug", Page: lazy(() => import("./Providers").then((m) => ({ default: m.Providers }))) },
  { path: "enrichment", label: "Enrichment", icon: "sparkles", Page: lazy(() => import("./Enrichment").then((m) => ({ default: m.Enrichment }))) },
  { path: "keys", label: "API keys", icon: "key", Page: lazy(() => import("./ApiKeys").then((m) => ({ default: m.ApiKeys }))) },
  { path: "agents", label: "Agents & MCP", icon: "bot", Page: lazy(() => import("./Agents").then((m) => ({ default: m.Agents }))) },
] satisfies { path: string; label: string; icon: IconName; Page: React.ComponentType }[];

export const settingsRoutes: RouteObject[] = [
  { index: true, element: <Navigate to={settingsSections[0].path} replace /> },
  ...settingsSections.map(({ path, Page }) => ({ path, element: <Page /> })),
];

export function SettingsNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Settings" className="mt-7 space-y-0.5">
      <h2 className="mb-2 px-3 text-xs font-medium text-faint">Workspace</h2>
      {settingsSections.map(({ path, label, icon }) => (
        <NavLink
          key={path}
          to={`/settings/${path}`}
          onClick={onNavigate}
          className={({ isActive }) => cx(
            "flex h-10 items-center gap-2.5 rounded-control px-3 text-sm transition-colors md:h-9",
            isActive ? "bg-subtle-strong font-medium text-fg" : "text-muted hover:bg-subtle hover:text-fg",
          )}
        >
          <Icon name={icon} />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

export function Settings() {
  const { sidebarExpanded } = useOutletContext<{ sidebarExpanded: boolean }>();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  return (
    <>
      <PageHeader title="Settings" compact>
        {!sidebarExpanded && (
          <select
            aria-label="Settings section"
            value={pathname.split("/")[2]}
            onChange={(e) => void navigate(e.target.value)}
            className={cx(selectClass, "max-w-[50vw] font-medium")}
          >
            {settingsSections.map(({ path, label }) => <option key={path} value={path}>{label}</option>)}
          </select>
        )}
      </PageHeader>
      <div key={pathname} className="relative min-h-0 flex-1 overflow-auto">
        <div className="mx-auto max-w-3xl px-4 pt-6 pb-16 [overflow-wrap:anywhere] sm:px-8 md:pt-10">
          <ReauthProvider>
            <Suspense fallback={<PageSpinner />}>
              <Outlet />
            </Suspense>
          </ReauthProvider>
        </div>
      </div>
    </>
  );
}

export function SettingsHeader({ title, children }: { title: string; children?: ReactNode }) {
  usePageTitle(`${title} · Settings`);
  return (
    <div className="mb-7">
      <h2 className="text-2xl font-semibold md:text-3xl">{title}</h2>
      {children && <p className="mt-1.5 text-sm leading-5.5 text-pretty text-muted">{children}</p>}
    </div>
  );
}

export function SettingsSubhead({ children, className }: { children: ReactNode; className?: string }) {
  return <h3 className={cx("mb-3 text-base font-semibold", className)}>{children}</h3>;
}
