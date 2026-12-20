import { lazy, Suspense, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { api, ApiError } from "./api";
import { useMe, useStatus } from "./queries";
import { Toaster } from "./components/Toaster";
import { ContactViews } from "./components/ContactViews";
import { SettingsNav } from "./pages/settings/Settings";
import { useTheme, type ThemeMode } from "./theme";
import { Avatar, Button, buttonClass, Crumbs, cx, EmptyState, ErrorNote, Icon, Kbd, Logo, NavMenu, PageHeader, quickFindModifier, Spinner, useMedia, useModal, useWide, type IconName } from "./ui";

const QuickFind = lazy(() => import("./components/QuickFind"));

const nav: { to: string; label: string; icon: IconName }[] = [
  { to: "/contacts", label: "Contacts", icon: "users" },
  { to: "/companies", label: "Companies", icon: "building" },
  { to: "/settings", label: "Settings", icon: "settings" },
];

const themes: { mode: ThemeMode; icon: IconName; label: string }[] = [
  { mode: "system", icon: "monitor", label: "System theme" },
  { mode: "light", icon: "sun", label: "Light theme" },
  { mode: "dark", icon: "moon", label: "Dark theme" },
];

export function Layout() {
  const me = useMe();
  const location = useLocation();
  const wide = useWide();
  const desktop = useMedia("(min-width: 64rem)");
  const [collapsed, setCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [finding, setFinding] = useState(false);
  const openFind = () => {
    setMenuOpen(false);
    setFinding(true);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== "k" || e.isComposing) return;
      if (document.querySelector("dialog[open]") || !me.data) return;
      e.preventDefault();
      setFinding(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [me.data]);
  // Here, not in NavBody: NavBody moves between the rail and the phone menu
  // as the window resizes, and the theme must follow the system throughout.
  const theme = useTheme();

  if (me.isPending) {
    return (
      <div className="grid h-full place-items-center">
        <Spinner />
      </div>
    );
  }
  if (me.error instanceof ApiError && me.error.status === 401) {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  }
  if (me.isError) {
    return (
      <div className="mx-auto mt-24 max-w-sm space-y-3 px-4">
        <ErrorNote error={me.error} />
        <Button onClick={() => void me.refetch()}>Try again</Button>
      </div>
    );
  }

  return (
    <NavMenu.Provider value={wide ? null : () => setMenuOpen(true)}>
      <Toaster>
        <div className="flex h-full bg-bg md:py-2 md:pr-2">
          {wide ? (
            <aside aria-label="Workspace" className={cx("flex w-16 shrink-0 flex-col", !collapsed && "lg:w-59")}>
              <NavBody label={me.data.label} theme={theme} onFind={openFind} compact={collapsed || !desktop} onToggle={desktop ? () => setCollapsed(!collapsed) : undefined} />
            </aside>
          ) : (
            <MenuSheet open={menuOpen} onClose={() => setMenuOpen(false)} label={me.data.label} theme={theme} onFind={openFind} />
          )}
          <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-surface md:rounded-overlay md:border md:border-line md:shadow-raised">
            <Outlet context={{ sidebarExpanded: desktop && !collapsed }} />
          </main>
          {finding && (
            <Suspense fallback={null}>
              <QuickFind destinations={nav} onClose={() => setFinding(false)} />
            </Suspense>
          )}
        </div>
      </Toaster>
    </NavMenu.Provider>
  );
}

type ThemeState = ReturnType<typeof useTheme>;

function MenuSheet({ open, onClose, label, theme, onFind }: { open: boolean; onClose: () => void; label: string; theme: ThemeState; onFind: () => void }) {
  const ref = useModal(open);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-label="Menu"
      data-sheet
      className="m-0 h-dvh max-h-none w-80 max-w-[90vw] border-0 bg-bg p-0 text-fg shadow-floating"
    >
      <div className="flex h-full flex-col">
        <NavBody label={label} theme={theme} onNavigate={onClose} onFind={onFind} />
      </div>
    </dialog>
  );
}

function NavBody({ label, theme: [theme, setTheme], compact, onNavigate, onToggle, onFind }: {
  label: string;
  theme: ThemeState;
  compact?: boolean;
  onNavigate?: () => void;
  onToggle?: () => void;
  onFind: () => void;
}) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const status = useStatus();
  const inSettings = useLocation().pathname.startsWith("/settings/");

  const logout = async () => {
    try {
      await api.auth.logout();
    } finally {
      queryClient.clear();
      void navigate("/login");
    }
  };

  return (
    <>
      <div className={cx("flex shrink-0 items-center gap-2", compact ? "flex-col py-3" : "h-18 pr-3 pl-5")}>
        <Link to="/contacts" aria-label="Keyring" onClick={onNavigate} className="flex items-center gap-2 rounded-control">
          <Logo />
          {!compact && <span className="text-xl font-semibold tracking-[-0.045em]">Keyring</span>}
        </Link>
        {onToggle && (
          <Button variant="ghost" size="sm" onClick={onToggle} aria-label={compact ? "Expand sidebar" : "Collapse sidebar"} title={compact ? "Expand sidebar" : "Collapse sidebar"} className={cx("w-8 px-0 text-faint", !compact && "ml-auto")}>
            <Icon name="panel" className="size-[17px]" />
          </Button>
        )}
        {onNavigate && (
          <Button variant="ghost" onClick={onNavigate} aria-label="Close menu" className="ml-auto w-9 px-0"><Icon name="x" className="size-5" /></Button>
        )}
      </div>

      <div className={cx("min-h-0 flex-1 overflow-y-auto py-2", compact ? "px-2" : "px-3.5")}>
        <button
          type="button"
          title={`Quick find (${quickFindModifier} + K)`}
          aria-keyshortcuts="Control+k Meta+k"
          onClick={onFind}
          className={cx(
            "mb-3 flex h-10 w-full items-center gap-2.5 rounded-control border border-line bg-surface text-sm text-muted shadow-raised transition-colors hover:border-line-hover hover:text-fg md:h-9",
            compact ? "justify-center" : "pr-2.5 pl-3",
          )}
        >
          <Icon name="search" className="size-[17px]" />
          <span className={compact ? "sr-only" : undefined}>Quick find</span>
          {!compact && <span aria-hidden="true" className="ml-auto hidden md:flex"><Kbd large>{quickFindModifier} K</Kbd></span>}
        </button>
        <nav aria-label="Main" className="flex flex-col gap-1">
          {nav.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              title={compact ? n.label : undefined}
              aria-label={n.label}
              onClick={onNavigate}
              className={({ isActive }) => cx(
                "flex h-10 items-center gap-2.5 rounded-control border text-sm font-medium transition-colors md:h-9",
                compact ? "justify-center" : "px-3",
                isActive ? "border-line bg-surface text-fg shadow-raised dark:bg-header" : "border-transparent text-muted hover:bg-subtle hover:text-fg",
              )}
            >
              <Icon name={n.icon} className="size-[17px]" />
              {!compact && n.label}
            </NavLink>
          ))}
        </nav>
        {!compact && (inSettings ? <SettingsNav onNavigate={onNavigate} /> : !!status.data?.contacts && <ContactViews onNavigate={onNavigate} />)}
      </div>

      <div className={cx("shrink-0 space-y-3 pt-2 pb-3", compact ? "px-2" : "px-3.5")}>
        <EnrichmentNotice compact={compact} onNavigate={onNavigate} />
        <div className={cx("flex rounded-control border border-line bg-subtle p-0.5", compact && "flex-col")} role="group" aria-label="Theme">
          {themes.map((t) => (
            <button
              key={t.mode}
              type="button"
              aria-pressed={theme === t.mode}
              aria-label={t.label}
              title={t.label}
              onClick={() => setTheme(t.mode)}
              className={cx(
                "flex min-h-8 flex-1 items-center justify-center rounded-inner border transition-colors md:min-h-7",
                theme === t.mode ? "border-line bg-surface text-fg shadow-raised dark:bg-header" : "border-transparent text-muted hover:text-fg",
              )}
            >
              <Icon name={t.icon} />
            </button>
          ))}
        </div>
        <div className={cx("flex items-center gap-1 border-t border-line pt-3", compact && "flex-col")}>
          <Link to="/settings/account" title={`Account for ${label}`} onClick={onNavigate} className="flex min-w-0 flex-1 items-center gap-2.5 rounded-control p-1 transition-colors hover:bg-subtle">
            <Avatar label={label} size={32} />
            <span className={compact ? "sr-only" : "truncate text-ui font-medium"}><span className="sr-only">Account for </span>{label}</span>
          </Link>
          <Button variant="ghost" size="sm" onClick={() => void logout()} aria-label="Log out" title="Log out" className="w-8 px-0 text-faint">
            <Icon name="logout" />
          </Button>
        </div>
      </div>
    </>
  );
}

/** The one place that says enrichment is off or paused, instead of every record repeating it. */
function EnrichmentNotice({ compact, onNavigate }: { compact?: boolean; onNavigate?: () => void }) {
  const status = useStatus();
  const s = status.data;
  if (!s || (s.enrichment_enabled && !s.enrichment_halt)) return null;
  const halted = s.enrichment_halt;
  const text = halted ? "Enrichment paused" : "Enrichment is off";
  return (
    <Link
      to="/settings/enrichment"
      onClick={onNavigate}
      aria-label={text}
      title={halted ? halted.reason : "Turn it on to fill in titles, companies and logos"}
      className={cx(
        "flex h-8 items-center gap-2 rounded-surface px-2.5 text-xs transition-colors",
        compact && "justify-center",
        halted ? "bg-warn-soft text-warn" : "text-muted hover:bg-subtle hover:text-fg",
      )}
    >
      <Icon name={halted ? "alert" : "sparkles"} className="size-3.5" />
      {!compact && <><span className="min-w-0 flex-1 truncate">{text}</span><Icon name="right" className="size-3.5 text-faint" /></>}
    </Link>
  );
}

export function NotFound({
  title = "Page not found",
  body = "That page does not exist.",
  parent,
}: {
  title?: string;
  body?: string;
  /** The list to go back to, as in "Contacts". */
  parent?: { label: string; to: string };
}) {
  const back = parent ?? { label: "Contacts", to: "/contacts" };
  return (
    <>
      <PageHeader title={parent ? <Crumbs parent={parent.label} to={parent.to} current="Not found" /> : "Not found"} />
      <div className="relative min-h-0 flex-1 overflow-auto px-4 py-16">
        <div className="mx-auto max-w-md">
          <EmptyState
            icon="search"
            title={title}
            action={
              <Link to={back.to} className={buttonClass()}>
                <Icon name="left" className="size-3.5" />
                Back to {back.label.toLowerCase()}
              </Link>
            }
          >
            {body}
          </EmptyState>
        </div>
      </div>
    </>
  );
}
