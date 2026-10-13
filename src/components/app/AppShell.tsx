import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import {
  Bell, FileText, LayoutDashboard, LogOut, Menu, MessageCircle, Settings, User, Users, BellRing, RefreshCw,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/site/Logo";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type NavItem = { label: string; icon: typeof LayoutDashboard; to: "/app/dashboard" | "/app/profile" | "/app/jobs" | "/app/saved" | "/app/applications" | "/app/resumes" | "/app/job-sync" | "/app/$section"; section?: string };

export const NAV: NavItem[] = [
  { label: "Dashboard", icon: LayoutDashboard, to: "/app/dashboard" },
  { label: "Resume Studio", icon: FileText, to: "/app/resumes" },
  { label: "AI Copilot", icon: MessageCircle, to: "/app/$section", section: "copilot" },
  { label: "Connections", icon: Users, to: "/app/$section", section: "connections" },
  { label: "Job Alerts", icon: BellRing, to: "/app/$section", section: "alerts" },
  { label: "Settings", icon: Settings, to: "/app/$section", section: "settings" },
];

export const isAdminQuery = queryOptions({
  queryKey: ["is-admin"],
  queryFn: async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return false;
    const { data } = await supabase.rpc("has_role", { _user_id: u.user.id, _role: "admin" });
    return !!data;
  },
  staleTime: 5 * 60_000,
});

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { data: isAdmin } = useQuery(isAdminQuery);
  const items: NavItem[] = isAdmin ? [...NAV.slice(0, -1), { label: "Job Sync", icon: RefreshCw, to: "/app/job-sync" }, NAV[NAV.length - 1]!] : NAV;
  return (
    <nav aria-label="App" className="flex flex-col gap-1 p-3">
      {items.map((n) => {
        const href = n.section ? `/app/${n.section}` : n.to;
        const active = path === href || (href !== "/app/dashboard" && path.startsWith(href + "/"));
        return (
          <Link
            key={n.label}
            to={n.to}
            params={{ section: n.section ?? "" }}
            {...(onNavigate ? { onClick: onNavigate } : {})}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition",
              active ? "bg-mint text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
            aria-current={active ? "page" : undefined}
          >
            <n.icon className="h-4 w-4" /> {n.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ email, name, children }: { email: string; name?: string | null | undefined; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const initials = (name || email).split(/\s|@/).filter(Boolean).slice(0, 2).map((s) => s[0]?.toUpperCase()).join("");
  const path = useRouterState({ select: (s) => s.location.pathname });
  const isDashboard = path === "/app/dashboard";

  const signOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/login", replace: true });
  };

  return (
    <div className="min-h-screen bg-app">
      <aside className="fixed inset-y-0 left-0 hidden w-52 flex-col border-r border-border bg-sidebar lg:flex">
        <div className="flex h-16 items-center px-5"><Logo /></div>
        <NavLinks />
      </aside>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <div className="flex h-16 items-center px-5"><Logo /></div>
          <NavLinks onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
      <div className="lg:pl-52">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background/90 px-4 backdrop-blur md:px-8">
          <Button variant="ghost" size="icon" className="rounded-lg lg:hidden" onClick={() => setOpen(true)} aria-label="Open navigation"><Menu /></Button>
          <span className="text-sm font-bold">{isDashboard ? "JOBS" : [...NAV, { label: "Job Sync", to: "/app/job-sync" } as NavItem].find((n) => path === (n.section ? `/app/${n.section}` : n.to))?.label || "CareerPilot"}</span>
          <div className="flex-1" />
          <Popover>
            <PopoverTrigger className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-muted" aria-label="Notifications"><Bell className="h-5 w-5" /></PopoverTrigger>
            <PopoverContent align="end" className="w-80">
              <p className="text-sm font-semibold">Notifications</p>
              <p className="mt-3 text-sm text-muted-foreground">You're all caught up. Match updates and interview reminders will show here.</p>
            </PopoverContent>
          </Popover>
          <DropdownMenu>
            <DropdownMenuTrigger className="flex h-11 w-11 items-center justify-center rounded-full bg-mint text-sm font-bold text-accent-foreground" aria-label="Account menu">{initials}</DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="truncate font-normal text-muted-foreground">{email}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild><Link to="/app/profile"><User /> Profile</Link></DropdownMenuItem>
              <DropdownMenuItem asChild><Link to="/app/$section" params={{ section: "settings" }}><Settings /> Settings</Link></DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={signOut}><LogOut /> Sign out</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        <main className={cn("px-4 md:px-6", isDashboard ? "py-0" : "py-8")}>{children}</main>
      </div>
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold md:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-muted-foreground">{description}</p>}
      </div>
      {actions}
    </div>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-2xl border border-border bg-card p-6 shadow-card", className)}>{children}</div>;
}
