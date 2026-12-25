import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  ChevronDown,
  HelpCircle,
  Home,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  UserCircle,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { ALL_NAV_ITEMS, APP_NAV_GROUPS } from "../../config/navigation";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { useWorkspace } from "../../context/WorkspaceContext";
import { platformApi } from "../../services/platform";
import { workspaceApi } from "../../services/workspace";
import { Badge, cn, Input, Logo, Modal, ThemeToggle } from "../ui";

function useClickOutside(onOutside: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handler = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        onOutside();
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onOutside();
    };
    document.addEventListener("mousedown", handler);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", handler);
      document.removeEventListener("keydown", onKey);
    };
  }, [onOutside]);
  return ref;
}

export function AppLayout() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { preference, setPreference } = useTheme();
  const {
    workspaces,
    activeWorkspace,
    activeWorkspaceId,
    setActiveWorkspaceId,
  } = useWorkspace();

  const queryClient = useQueryClient();
  const headerProjectsQuery = useQuery({
    queryKey: ["projects", activeWorkspaceId, "", "", ""],
    queryFn: () => workspaceApi.listProjects(activeWorkspaceId!),
    enabled: Boolean(activeWorkspaceId),
    staleTime: 30_000,
  });

  const notificationsQuery = useQuery({
    queryKey: ["notifications", activeWorkspaceId],
    queryFn: () => platformApi.listNotifications(activeWorkspaceId!),
    enabled: Boolean(activeWorkspaceId),
    staleTime: 30_000,
  });

  const unreadCount = notificationsQuery.data?.unreadCount ?? 0;
  const notificationList = notificationsQuery.data?.notifications ?? [];
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [openMenu, setOpenMenu] = useState<
    null | "workspace" | "project" | "notifications" | "help" | "profile"
  >(null);

  const menuContainerRef = useClickOutside(() => setOpenMenu(null));

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ALL_NAV_ITEMS;
    return ALL_NAV_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  const toggleMenu = (
    name: "workspace" | "project" | "notifications" | "help" | "profile",
  ) => {
    setOpenMenu((prev) => (prev === name ? null : name));
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-sf-border px-4">
        <Link to="/" aria-label="SecureFlow homepage">
          <Logo size="sm" />
        </Link>
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setSidebarOpen(false)}
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-sf-text-muted hover:bg-sf-bg-subtle hover:text-sf-text lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav
        aria-label="Application sidebar"
        className="flex-1 space-y-5 overflow-y-auto px-3 py-4"
      >
        {APP_NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-2.5 text-[11px] font-semibold tracking-wider text-sf-text-muted uppercase">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                          isActive
                            ? "bg-sf-accent-soft text-sf-accent-soft-text"
                            : "text-sf-text-secondary hover:bg-sf-bg-subtle hover:text-sf-text",
                        )
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-sf-border p-3">
        <div className="rounded-lg border border-sf-border bg-sf-bg-subtle p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-sf-text">
              Workspace Active
            </span>
            <Badge variant="primary">Phase 4</Badge>
          </div>
          <p className="mt-1 text-xs text-sf-text-muted">
            {activeWorkspace
              ? `Role: ${activeWorkspace.role}`
              : "Create a workspace to begin."}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-sf-bg text-sf-text">
      {/* Desktop persistent sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-sf-border bg-sf-sidebar lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile navigation drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-sf-overlay backdrop-blur-[2px]"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside
            aria-label="Mobile navigation drawer"
            className="relative z-10 h-full w-72 max-w-[85vw] border-r border-sf-border bg-sf-sidebar shadow-sf-pop"
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header
          ref={menuContainerRef}
          className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-sf-border bg-sf-topbar px-4 backdrop-blur-md sm:px-6"
        >
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-sf-border bg-sf-surface text-sf-text-secondary hover:bg-sf-surface-hover hover:text-sf-text lg:hidden"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>

            {/* Workspace selector */}
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => toggleMenu("workspace")}
                aria-expanded={openMenu === "workspace"}
                className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-sf-border bg-sf-surface px-3 text-xs font-medium text-sf-text-secondary hover:bg-sf-surface-hover hover:text-sf-text"
              >
                <span className="text-sf-text-muted">Workspace:</span>
                <span className="max-w-[130px] truncate text-sf-text">
                  {activeWorkspace?.name ?? "None selected"}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-sf-text-muted" />
              </button>
              {openMenu === "workspace" && (
                <div className="absolute left-0 mt-2 w-64 rounded-xl border border-sf-border bg-sf-surface p-2 shadow-sf-pop">
                  <p className="px-2 py-1 text-[10px] font-semibold tracking-wider text-sf-text-muted uppercase">
                    Your Workspaces
                  </p>
                  {workspaces.length === 0 ? (
                    <p className="px-2 py-2 text-xs text-sf-text-muted">
                      No workspaces yet.
                    </p>
                  ) : (
                    <ul className="max-h-56 space-y-0.5 overflow-y-auto">
                      {workspaces.map((ws) => (
                        <li key={ws.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveWorkspaceId(ws.id);
                              setOpenMenu(null);
                            }}
                            className={cn(
                              "flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors",
                              ws.id === activeWorkspaceId
                                ? "bg-sf-accent-soft text-sf-accent-soft-text"
                                : "text-sf-text-secondary hover:bg-sf-bg-subtle",
                            )}
                          >
                            <span className="truncate font-medium">
                              {ws.name}
                            </span>
                            <Badge variant="muted">{ws.role}</Badge>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <Link
                    to="/onboarding"
                    onClick={() => setOpenMenu(null)}
                    className="mt-1 flex items-center gap-1.5 border-t border-sf-border px-2.5 pt-2 pb-1 text-xs font-medium text-sf-primary hover:underline"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Create workspace
                  </Link>
                </div>
              )}
            </div>

            {/* Project selector */}
            <div className="relative hidden xl:block">
              <button
                type="button"
                onClick={() => toggleMenu("project")}
                aria-expanded={openMenu === "project"}
                className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-sf-border bg-sf-surface px-3 text-xs font-medium text-sf-text-secondary hover:bg-sf-surface-hover hover:text-sf-text"
              >
                <span className="text-sf-text-muted">Project:</span>
                <span className="text-sf-text">
                  {(headerProjectsQuery.data?.projects ?? []).length > 0
                    ? `${(headerProjectsQuery.data?.projects ?? []).length} project(s)`
                    : "All projects"}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-sf-text-muted" />
              </button>
              {openMenu === "project" && (
                <div className="absolute left-0 mt-2 w-64 rounded-xl border border-sf-border bg-sf-surface p-2 shadow-sf-pop">
                  <p className="px-2 py-1 text-[10px] font-semibold tracking-wider text-sf-text-muted uppercase">
                    Workspace Projects
                  </p>
                  {(headerProjectsQuery.data?.projects ?? []).length === 0 ? (
                    <p className="px-2 py-2 text-xs text-sf-text-muted">
                      No projects in this workspace yet.
                    </p>
                  ) : (
                    <ul className="max-h-56 space-y-0.5 overflow-y-auto">
                      {(headerProjectsQuery.data?.projects ?? []).map((proj) => (
                        <li key={proj.id}>
                          <Link
                            to={`/app/projects/${proj.id}`}
                            onClick={() => setOpenMenu(null)}
                            className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs text-sf-text-secondary hover:bg-sf-bg-subtle hover:text-sf-text"
                          >
                            <span className="truncate font-medium">
                              {proj.name}
                            </span>
                            <Badge variant="muted" className="capitalize">
                              {proj.environment}
                            </Badge>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                  <Link
                    to="/app/projects"
                    onClick={() => setOpenMenu(null)}
                    className="mt-1 block border-t border-sf-border px-2.5 pt-2 pb-1 text-xs font-medium text-sf-primary hover:underline"
                  >
                    Manage all projects →
                  </Link>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Global search trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Open global search"
              className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-sf-border bg-sf-surface px-3 text-xs text-sf-text-muted transition-colors hover:border-sf-border-strong hover:text-sf-text sm:w-48 md:w-56"
            >
              <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden flex-1 text-left sm:inline">
                Search pages...
              </span>
              <kbd className="hidden rounded border border-sf-border bg-sf-bg-subtle px-1.5 py-0.5 font-mono text-[10px] sm:inline">
                Ctrl K
              </kbd>
            </button>

            {/* Notifications popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => toggleMenu("notifications")}
                aria-label="Notifications"
                aria-expanded={openMenu === "notifications"}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-sf-border bg-sf-surface text-sf-text-secondary hover:bg-sf-surface-hover hover:text-sf-text"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-sf-danger"
                  />
                )}
              </button>
              {openMenu === "notifications" && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-sf-border bg-sf-surface p-3 shadow-sf-pop">
                  <div className="flex items-center justify-between px-1">
                    <p className="text-xs font-semibold text-sf-text">
                      Notifications
                    </p>
                    <Badge variant={unreadCount > 0 ? "danger" : "muted"}>
                      {unreadCount} unread
                    </Badge>
                  </div>
                  {notificationList.length === 0 ? (
                    <p className="mt-2 px-1 text-xs text-sf-text-muted">
                      No notifications yet. Pipeline, scan, and deployment alerts
                      will appear here once connected.
                    </p>
                  ) : (
                    <ul className="mt-2 max-h-64 divide-y divide-sf-border overflow-y-auto">
                      {notificationList.map((n) => (
                        <li key={n.id} className="px-1 py-2">
                          <div className="flex items-start justify-between gap-2">
                            <p
                              className={cn(
                                "text-xs text-sf-text",
                                !n.isRead && "font-semibold",
                              )}
                            >
                              {n.title}
                            </p>
                            {!n.isRead && activeWorkspaceId && (
                              <button
                                type="button"
                                onClick={() => {
                                  void platformApi
                                    .markNotificationRead(activeWorkspaceId, n.id)
                                    .then(() =>
                                      queryClient.invalidateQueries({
                                        queryKey: ["notifications", activeWorkspaceId],
                                      }),
                                    );
                                }}
                                className="cursor-pointer text-[10px] font-medium text-sf-primary hover:underline"
                              >
                                Mark read
                              </button>
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-sf-text-muted">
                            {n.message}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* Help popover */}
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => toggleMenu("help")}
                aria-label="Help and documentation"
                aria-expanded={openMenu === "help"}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-sf-border bg-sf-surface text-sf-text-secondary hover:bg-sf-surface-hover hover:text-sf-text"
              >
                <HelpCircle className="h-4 w-4" />
              </button>
              {openMenu === "help" && (
                <div className="absolute right-0 mt-2 w-64 rounded-xl border border-sf-border bg-sf-surface p-3 shadow-sf-pop">
                  <p className="text-xs font-semibold text-sf-text">
                    Help &amp; Resources
                  </p>
                  <ul className="mt-2 space-y-1 text-xs">
                    <li>
                      <a
                        href="/#how-it-works"
                        onClick={() => setOpenMenu(null)}
                        className="block rounded-md px-2 py-1.5 text-sf-text-secondary hover:bg-sf-bg-subtle hover:text-sf-text"
                      >
                        DevSecOps workflow overview
                      </a>
                    </li>
                    <li>
                      <a
                        href="/#documentation"
                        onClick={() => setOpenMenu(null)}
                        className="block rounded-md px-2 py-1.5 text-sf-text-secondary hover:bg-sf-bg-subtle hover:text-sf-text"
                      >
                        Platform documentation summary
                      </a>
                    </li>
                    <li className="px-2 pt-1 text-[11px] text-sf-text-muted">
                      Tip: Press <kbd className="font-mono">Ctrl+K</kbd> to jump
                      to any page.
                    </li>
                  </ul>
                </div>
              )}
            </div>

            <ThemeToggle />

            {/* Profile menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => toggleMenu("profile")}
                aria-label="User profile menu"
                aria-expanded={openMenu === "profile"}
                className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-sf-border bg-sf-surface px-2.5 text-xs font-medium text-sf-text-secondary hover:bg-sf-surface-hover hover:text-sf-text"
              >
                <UserCircle className="h-4.5 w-4.5" />
                <span className="hidden max-w-[120px] truncate md:inline">
                  {user?.name ?? "Account"}
                </span>
                <ChevronDown className="hidden h-3.5 w-3.5 text-sf-text-muted md:inline" />
              </button>
              {openMenu === "profile" && (
                <div className="absolute right-0 mt-2 w-60 rounded-xl border border-sf-border bg-sf-surface p-2 shadow-sf-pop">
                  <div className="border-b border-sf-border px-2.5 py-2">
                    <p className="truncate text-xs font-semibold text-sf-text">
                      {user?.name}
                    </p>
                    <p className="truncate text-[11px] text-sf-text-muted">
                      {user?.email}
                    </p>
                  </div>
                  <div className="py-1">
                    <p className="px-2.5 py-1 text-[10px] font-semibold tracking-wider text-sf-text-muted uppercase">
                      Theme
                    </p>
                    <div className="grid grid-cols-3 gap-1 px-2 py-1">
                      {(["light", "dark", "system"] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setPreference(mode)}
                          className={cn(
                            "cursor-pointer rounded-md px-2 py-1 text-[11px] font-medium capitalize transition-colors",
                            preference === mode
                              ? "bg-sf-accent-soft text-sf-accent-soft-text"
                              : "text-sf-text-secondary hover:bg-sf-bg-subtle",
                          )}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-0.5 border-t border-sf-border pt-1 text-xs">
                    <Link
                      to="/app/profile"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sf-text-secondary hover:bg-sf-bg-subtle hover:text-sf-text"
                    >
                      <UserCircle className="h-3.5 w-3.5" />
                      Profile
                    </Link>
                    <Link
                      to="/app/settings"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sf-text-secondary hover:bg-sf-bg-subtle hover:text-sf-text"
                    >
                      <Settings className="h-3.5 w-3.5" />
                      Settings
                    </Link>
                    <Link
                      to="/"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sf-text-secondary hover:bg-sf-bg-subtle hover:text-sf-text"
                    >
                      <Home className="h-3.5 w-3.5" />
                      Public Homepage
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu(null);
                        void logout().then(() =>
                          navigate("/login", { replace: true }),
                        );
                      }}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sf-danger hover:bg-sf-danger-soft"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>

      {/* Global Search Modal */}
      <Modal
        open={searchOpen}
        onClose={() => {
          setSearchOpen(false);
          setSearchQuery("");
        }}
        title="Jump to page"
      >
        <div className="space-y-3">
          <Input
            autoFocus
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search workspace, DevSecOps, or settings pages..."
            aria-label="Search application pages"
          />
          <ul className="max-h-72 space-y-1 overflow-y-auto">
            {filteredItems.length === 0 ? (
              <li className="px-3 py-6 text-center text-sm text-sf-text-muted">
                No matching pages found.
              </li>
            ) : (
              filteredItems.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <button
                      type="button"
                      onClick={() => {
                        navigate(item.to);
                        setSearchOpen(false);
                        setSearchQuery("");
                      }}
                      className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-sf-bg-subtle"
                    >
                      <Icon className="h-4 w-4 shrink-0 text-sf-primary" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-sf-text">
                          {item.label}
                        </p>
                        <p className="truncate text-xs text-sf-text-muted">
                          {item.description}
                        </p>
                      </div>
                      <Badge variant="muted">{item.phase}</Badge>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      </Modal>
    </div>
  );
}
