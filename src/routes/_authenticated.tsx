import { createFileRoute, Outlet, Link, useLocation, useNavigate, redirect } from "@tanstack/react-router";
import { useState } from "react";
import {
  LayoutDashboard, Users, Calendar, Settings, Menu, X,
  Home, Wrench, ClipboardCheck, Receipt, Car, Briefcase, FileText,
  CheckSquare, LogOut, History,
} from "lucide-react";
import logoNavy from "@/assets/bellamare-logo-navy.jpg";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/hooks/use-current-user";

export const Route = createFileRoute("/_authenticated")({
  // Session lives in browser storage; the server can't see it, so skip SSR
  // here to avoid a server-side redirect loop back to /login.
  ssr: false,
  beforeLoad: async () => {
    // getUser() re-validates with the auth server; getSession() alone can
    // return a cached session whose refresh token was revoked, which made
    // the app bounce between /login and /app on some devices.
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      await supabase.auth.signOut(); // clear any stale cached session
      throw redirect({ to: "/login" });
    }
    // If the user signed in without "Stay signed in", the session-active flag
    // lives in sessionStorage (cleared when browser closes). If it's gone but
    // the Supabase session still exists in localStorage, we sign them out so
    // they must log in again — respecting their "don't remember me" choice.
    const remembered = localStorage.getItem("bellamare-remember-me");
    const sessionActive = sessionStorage.getItem("bellamare-session-active");
    if (!remembered && !sessionActive) {
      await supabase.auth.signOut();
      throw redirect({ to: "/login" });
    }
  },
  component: AppLayout,
});

type NavItem = { to: string; label: string; icon: typeof LayoutDashboard; exact?: boolean };
type NavGroup = { label: string; items: NavItem[] };

const groups: NavGroup[] = [
  {
    label: "Operations",
    items: [
      { to: "/app", label: "Dashboard", icon: LayoutDashboard, exact: true },
      { to: "/app/calendar", label: "Calendar", icon: Calendar },
      { to: "/app/inspections", label: "Inspections", icon: ClipboardCheck },
      { to: "/app/maintenance", label: "Maintenance", icon: Wrench },
      { to: "/app/arrivals", label: "Arrivals & Departures", icon: CheckSquare },
    ],
  },
  {
    label: "Catalog",
    items: [
      { to: "/app/properties", label: "Properties", icon: Home },
      { to: "/app/vendors", label: "Vendors", icon: Briefcase },
      { to: "/app/vehicles", label: "Vehicles", icon: Car },
      { to: "/app/guests", label: "Guests", icon: Users },
    ],
  },
  {
    label: "Finance",
    items: [
      { to: "/app/expenses", label: "Expenses", icon: Receipt },
      { to: "/app/reports", label: "Reports", icon: FileText },
    ],
  },
  {
    label: "Workspace",
    items: [
      { to: "/app/settings", label: "Settings", icon: Settings },
      { to: "/app/log", label: "Activity Log", icon: History },
    ],
  },
];

function AppLayout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const { user } = useCurrentUser();

  const isActive = (to: string, exact?: boolean) =>
    exact ? pathname === to : pathname === to || pathname.startsWith(to + "/");

  async function handleLogout() {
    await supabase.auth.signOut();
    localStorage.removeItem("bellamare-remember-me");
    sessionStorage.removeItem("bellamare-session-active");
    navigate({ to: "/login" });
  }

  const displayName = user?.user_metadata?.display_name
    ?? user?.email?.split("@")[0]
    ?? "—";

  return (
    <div className="flex min-h-screen flex-col bg-background md:flex-row">
      {/* Mobile top bar */}
      <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-sidebar-border/40 bg-sidebar px-4 pb-3 pt-[calc(0.75rem_+_env(safe-area-inset-top))] text-sidebar-foreground md:hidden">
        <Link to="/app" className="flex items-center gap-2">
          <img src={logoNavy} alt="Bellamare" className="h-8 w-8 rounded-sm object-cover ring-1 ring-gold/40" />
          <span className="font-display text-base tracking-wide">Bellamare</span>
        </Link>
        <button
          onClick={() => setOpen((v) => !v)}
          className="rounded-md p-1.5 hover:bg-sidebar-accent/60"
          aria-label="Toggle menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {open && (
        <nav className="no-print fixed inset-x-0 top-[calc(52px_+_env(safe-area-inset-top))] z-20 max-h-[80vh] overflow-y-auto border-b border-sidebar-border/40 bg-sidebar p-3 text-sidebar-foreground md:hidden">
          {groups.map((g) => (
            <div key={g.label} className="mb-3">
              <p className="px-3 pb-1.5 text-[9px] uppercase tracking-[0.22em] text-sidebar-foreground/40">{g.label}</p>
              {g.items.map((n) => {
                const Icon = n.icon;
                const active = isActive(n.to, n.exact);
                return (
                  <Link
                    key={n.to}
                    to={n.to}
                    onClick={() => setOpen(false)}
                    className={`mb-0.5 flex items-center gap-3 rounded-md px-3 py-2 text-sm ${
                      active ? "bg-sidebar-accent text-gold" : "text-sidebar-foreground/80"
                    }`}
                  >
                    <Icon className="h-4 w-4" /> {n.label}
                  </Link>
                );
              })}
            </div>
          ))}
          {/* Mobile logout */}
          <div className="mt-3 border-t border-sidebar-border/40 pt-3">
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-destructive"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </nav>
      )}

      <aside className="no-print hidden w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground md:flex">
        <Link to="/app" className="flex items-center gap-3 px-6 py-6">
          <img src={logoNavy} alt="Bellamare" className="h-11 w-11 rounded-md object-cover ring-1 ring-gold/40 shadow-elegant" />
          <div className="leading-tight">
            <p className="font-display text-lg tracking-wide">Bellamare</p>
            <p className="text-[10px] uppercase tracking-[0.2em] text-sidebar-foreground/50">Property OS</p>
          </div>
        </Link>
        <nav className="flex-1 overflow-y-auto px-3 py-2">
          {groups.map((g) => (
            <div key={g.label} className="mb-4">
              <p className="px-3 pb-1.5 text-[9px] uppercase tracking-[0.22em] text-sidebar-foreground/40">{g.label}</p>
              {g.items.map((n) => {
                const Icon = n.icon;
                const active = isActive(n.to, n.exact);
                return (
                  <Link
                    key={n.to}
                    to={n.to}
                    className={`mb-0.5 flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
                      active ? "bg-sidebar-accent text-gold" : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60"
                    }`}
                  >
                    <Icon className="h-4 w-4" /> {n.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* User + logout */}
        <div className="border-t border-sidebar-border/60 px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-sidebar-foreground">{displayName}</p>
              <p className="truncate text-[10px] text-sidebar-foreground/40">{user?.email ?? ""}</p>
            </div>
            <button
              onClick={handleLogout}
              title="Sign out"
              className="shrink-0 rounded-md p-1.5 text-sidebar-foreground/50 hover:bg-sidebar-accent/60 hover:text-destructive"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-x-hidden">
        <Outlet />
      </main>
    </div>
  );
}
