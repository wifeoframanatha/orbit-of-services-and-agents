import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell, ChevronDown, ChevronRight, CircleHelp, Grid3x3, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Plus, Search, Settings, UserRound,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { fmtDateTime } from "@/lib/format";
import { APP_NAME, LogoMark } from "./Logo";
import { WORKSPACES, SHARED_ITEMS, workspaceForPath, requestPath, type Workspace } from "./nav";

function isActive(path: string, to: string, exact?: boolean) {
  return exact ? path === to : path === to || path.startsWith(to + "/");
}

function SidebarNav({ ws, collapsed, path, onNavigate }: { ws: Workspace; collapsed: boolean; path: string; onNavigate?: () => void }) {
  const [filter, setFilter] = useState("");
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const f = filter.trim().toLowerCase();
  return (
    <nav className="flex min-h-0 flex-1 flex-col">
      {!collapsed && (
        <div className="px-3 pb-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-sidebar-foreground/60" />
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Search menu"
              aria-label="Search menu"
              className="h-7 w-full rounded-md border border-sidebar-border bg-sidebar-accent/60 pl-7 pr-2 text-[12.5px] text-sidebar-accent-foreground placeholder:text-sidebar-foreground/50 outline-hidden focus:border-sidebar-primary"
            />
          </div>
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {[...ws.groups, { label: "General", items: SHARED_ITEMS }].map((g) => {
          const items = g.items.filter((i) => !f || i.label.toLowerCase().includes(f));
          if (!items.length) return null;
          const open = f ? true : !closed.has(g.label);
          return (
            <div key={g.label} className="mb-1">
              {!collapsed && (
                <button
                  onClick={() => setClosed((s) => { const n = new Set(s); if (n.has(g.label)) n.delete(g.label); else n.add(g.label); return n; })}
                  className="flex w-full items-center justify-between px-2 pb-1 pt-2 text-[10.5px] font-semibold uppercase tracking-wider text-sidebar-foreground/55 hover:text-sidebar-foreground"
                >
                  {g.label}
                  <ChevronDown className={cn("size-3 transition-transform", !open && "-rotate-90")} />
                </button>
              )}
              <AnimatePresence initial={false}>
                {open && (
                  <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.15 }} className="overflow-hidden">
                    {items.map((i) => {
                      const active = isActive(path, i.to, i.exact);
                      return (
                        <li key={i.to}>
                          <Link
                            to={i.to}
                            onClick={onNavigate}
                            title={collapsed ? i.label : undefined}
                            className={cn(
                              "relative flex items-center gap-2.5 rounded-md px-2 py-1.5 text-[13px] text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                              active && "bg-sidebar-accent font-medium text-sidebar-accent-foreground",
                              collapsed && "justify-center",
                            )}
                          >
                            {active && <span className="absolute inset-y-1 left-0 w-0.5 rounded-full bg-sidebar-primary" />}
                            <span className={cn("grid size-6 shrink-0 place-items-center rounded-[5px] text-white shadow-sm transition-transform", ZOHO_TILES[(i.label.length + i.to.length) % 4], active && "scale-105 ring-2 ring-white/20")}><i.icon className="size-3.5" /></span>
                            {!collapsed && <span className="truncate">{i.label}</span>}
                          </Link>
                        </li>
                      );
                    })}
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </nav>
  );
}

const ZOHO_TILES = ["bg-zoho-blue","bg-zoho-green","bg-zoho-red","bg-zoho-yellow"];

function WorkspaceSwitcher({ ws, collapsed }: { ws: Workspace; collapsed: boolean }) {
  const { data: me } = useMe();
  const available = WORKSPACES.filter((w) => me?.roles.includes(w.role));
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className={cn("mx-2 mb-2 flex items-center gap-2 rounded-md border border-sidebar-border bg-sidebar-accent/50 px-2 py-1.5 text-left hover:bg-sidebar-accent", collapsed && "justify-center")}>
          <span className="grid size-6 shrink-0 place-items-center rounded bg-sidebar-primary text-[11px] font-bold text-sidebar-primary-foreground">{ws.label[0]}</span>
          {!collapsed && (
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12.5px] font-medium text-sidebar-accent-foreground">{ws.label}</span>
              <span className="block truncate text-[11px] text-sidebar-foreground/60">{me?.fullName}</span>
            </span>
          )}
          {!collapsed && <ChevronDown className="size-3.5 text-sidebar-foreground/60" />}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuLabel>Switch workspace</DropdownMenuLabel>
        {available.map((w) => (
          <DropdownMenuItem key={w.role} asChild>
            <Link to={w.base}>{w.label}{w.role === ws.role && <span className="ml-auto text-[11px] text-muted-foreground">Current</span>}</Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function AppSwitcher({ ws }: { ws: Workspace }) {
  const items = ws.groups.flatMap((g) => g.items);
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="size-8" aria-label="Applications"><Grid3x3 className="size-4" /></Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 p-2">
        <div className="px-1 pb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{ws.label} apps</div>
        <div className="grid grid-cols-3 gap-1">
          {items.map((i) => (
            <Link key={i.to} to={i.to} className="flex flex-col items-center gap-1.5 rounded-md p-2 text-center text-[11.5px] text-foreground hover:bg-accent">
              <span className="grid size-9 place-items-center rounded-md border bg-accent text-primary"><i.icon className="size-4" /></span>
              <span className="leading-tight">{i.label}</span>
            </Link>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function Notifications({ ws }: { ws: Workspace }) {
  const qc = useQueryClient();
  const { data = [] } = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => (await supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(30)).data ?? [],
    refetchInterval: 30_000,
  });
  const unread = data.filter((n) => !n.read).length;
  const markAll = useMutation({
    mutationFn: async () => { await supabase.from("notifications").update({ read: true }).eq("read", false); },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });
  const navigate = useNavigate();
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative size-8" aria-label="Notifications">
          <Bell className="size-4" />
          {unread > 0 && <span className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-destructive px-1 text-[9.5px] font-semibold leading-4 text-destructive-foreground">{unread}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-96 p-0">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <span className="text-[13px] font-semibold">Notifications</span>
          <Button variant="link" size="sm" className="h-auto p-0 text-[12px]" disabled={!unread} onClick={() => markAll.mutate()}>Mark all read</Button>
        </div>
        <div className="max-h-96 overflow-y-auto">
          {data.length === 0 && <div className="p-6 text-center text-[12.5px] text-muted-foreground">You're all caught up.</div>}
          {data.map((n) => (
            <button
              key={n.id}
              onClick={async () => {
                if (!n.read) { await supabase.from("notifications").update({ read: true }).eq("id", n.id); qc.invalidateQueries({ queryKey: ["notifications"] }); }
                const m = n.link?.match(/\/(admin\/requests|client\/requests|vendor\/tasks)\/([0-9a-f-]{36})/);
                if (m?.[2]) navigate({ to: requestPath(ws.role), params: { id: m[2] } });
                else if (n.link === "/admin/finance") navigate({ to: "/admin/finance" });
              }}
              className={cn("block w-full border-b px-3 py-2 text-left last:border-0 hover:bg-accent/50", !n.read && "bg-accent/30")}
            >
              <div className="flex items-start gap-2">
                {!n.read && <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />}
                <div className="min-w-0">
                  <div className="truncate text-[12.5px] font-medium">{n.title}</div>
                  {n.body && <div className="truncate text-[12px] text-muted-foreground">{n.body}</div>}
                  <div className="text-[11px] text-muted-foreground">{fmtDateTime(n.created_at)}</div>
                </div>
              </div>
            </button>
          ))}
        </div>
        <div className="border-t p-1.5"><Button asChild variant="ghost" size="sm" className="w-full"><Link to="/notifications">View all</Link></Button></div>
      </PopoverContent>
    </Popover>
  );
}

function GlobalSearch({ ws, open, setOpen }: { ws: Workspace; open: boolean; setOpen: (v: boolean) => void }) {
  const navigate = useNavigate();
  const { data = [] } = useQuery({
    queryKey: ["search-requests"],
    enabled: open,
    queryFn: async () => (await supabase.from("service_requests").select("id, ref_code, task_code, title, status").order("created_at", { ascending: false }).limit(200)).data ?? [],
  });
  const pages = ws.groups.flatMap((g) => g.items);
  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Search requests, tasks and pages…" />
      <CommandList>
        <CommandEmpty>No results.</CommandEmpty>
        <CommandGroup heading="Pages">
          {pages.map((p) => (
            <CommandItem key={p.to} value={`page ${p.label}`} onSelect={() => { setOpen(false); navigate({ to: p.to }); }}>
              <p.icon className="size-4" /> {p.label}
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Requests">
          {data.map((r) => (
            <CommandItem key={r.id} value={`${r.ref_code} ${r.task_code ?? ""} ${r.title}`} onSelect={() => { setOpen(false); navigate({ to: requestPath(ws.role), params: { id: r.id } }); }}>
              <span className="font-mono text-[11.5px] text-muted-foreground">{r.task_code ?? r.ref_code}</span> {r.title}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}

function Breadcrumbs({ ws, path }: { ws: Workspace; path: string }) {
  const all = [...ws.groups.flatMap((g) => g.items), ...SHARED_ITEMS];
  const match = [...all].sort((a, b) => b.to.length - a.to.length).find((i) => isActive(path, i.to, i.exact));
  const isDetail = match && path !== match.to;
  return (
    <div className="flex min-w-0 items-center gap-1 text-[12px] text-muted-foreground">
      <Link to={ws.base} className="truncate hover:text-foreground">{ws.label}</Link>
      {match && match.to !== ws.base && (<><ChevronRight className="size-3 shrink-0" />{isDetail ? <Link to={match.to} className="truncate hover:text-foreground">{match.label}</Link> : <span className="truncate text-foreground">{match.label}</span>}</>)}
      {isDetail && (<><ChevronRight className="size-3 shrink-0" /><span className="truncate text-foreground">Record</span></>)}
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { data: me } = useMe();
  const ws = useMemo(() => workspaceForPath(path, me?.roles ?? []), [path, me?.roles]);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const qc = useQueryClient();
  const navigate = useNavigate();

  const signOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  const quick =
    ws.role === "admin"
      ? [{ label: "Service", to: "/admin/services" }, { label: "Invoice", to: "/admin/finance" }]
      : ws.role === "client"
        ? [{ label: "Service request", to: "/client/new" }, { label: "Company profile", to: "/client/company" }]
        : [{ label: "Credential", to: "/vendor/profile" }];

  const brand = (
    <div className={cn("flex h-12 items-center gap-2 px-3", collapsed && "justify-center px-0")}>
      <LogoMark className="size-7 shrink-0" />
      {!collapsed && <span className="truncate text-[14px] font-semibold tracking-tight text-sidebar-accent-foreground">{APP_NAME}</span>}
    </div>
  );

  return (
    <div className="flex min-h-screen w-full bg-background">
      <motion.aside
        animate={{ width: collapsed ? 56 : 232 }}
        transition={{ duration: 0.18, ease: "easeOut" }}
        className="sticky top-0 hidden h-screen shrink-0 flex-col overflow-hidden bg-sidebar text-sidebar-foreground md:flex"
      >
        {brand}
        <WorkspaceSwitcher ws={ws} collapsed={collapsed} />
        <SidebarNav ws={ws} collapsed={collapsed} path={path} />
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="flex items-center gap-2 border-t border-sidebar-border px-4 py-2.5 text-[12px] text-sidebar-foreground/70 hover:text-sidebar-accent-foreground"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <PanelLeftOpen className="size-4" /> : <><PanelLeftClose className="size-4" /> Collapse</>}
        </button>
      </motion.aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="flex w-64 flex-col bg-sidebar p-0 text-sidebar-foreground">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          {brand}
          <WorkspaceSwitcher ws={ws} collapsed={false} />
          <SidebarNav ws={ws} collapsed={false} path={path} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-12 items-center gap-2 border-b bg-topbar px-2 shadow-panel sm:px-3">
          <span aria-hidden className="brand-stripe absolute inset-x-0 top-0 h-[3px]" />
          <Button variant="ghost" size="icon" className="size-8 md:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu className="size-4" /></Button>
          <AppSwitcher ws={ws} />
          <div className="hidden min-w-0 sm:block"><Breadcrumbs ws={ws} path={path} /></div>
          <div className="ml-auto flex items-center gap-1">
            <button
              onClick={() => setSearchOpen(true)}
              className="hidden h-8 w-64 items-center gap-2 rounded-md border bg-muted/60 px-2.5 text-[12.5px] text-muted-foreground hover:bg-muted lg:flex"
            >
              <Search className="size-3.5" /> Search everything…
              <kbd className="ml-auto rounded border bg-card px-1 text-[10px]">Ctrl K</kbd>
            </button>
            <Button variant="ghost" size="icon" className="size-8 lg:hidden" onClick={() => setSearchOpen(true)} aria-label="Search"><Search className="size-4" /></Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" className="h-8 gap-1"><Plus className="size-3.5" /><span className="hidden sm:inline">Create</span></Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Quick create</DropdownMenuLabel>
                {quick.map((q) => <DropdownMenuItem key={q.to} asChild><Link to={q.to}>{q.label}</Link></DropdownMenuItem>)}
              </DropdownMenuContent>
            </DropdownMenu>
            <Notifications ws={ws} />
            <Button variant="ghost" size="icon" className="size-8" onClick={() => setHelpOpen(true)} aria-label="Help centre"><CircleHelp className="size-4" /></Button>
            {ws.role === "admin" && <Button asChild variant="ghost" size="icon" className="size-8" aria-label="Settings"><Link to="/admin/settings"><Settings className="size-4" /></Link></Button>}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="ml-1 grid size-8 place-items-center rounded-full bg-primary text-[12px] font-semibold text-primary-foreground" aria-label="Profile">
                  {(me?.fullName ?? "U").slice(0, 1).toUpperCase()}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div className="truncate text-[13px]">{me?.fullName}</div>
                  <div className="truncate text-[11.5px] font-normal text-muted-foreground">{me?.email}</div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild><Link to="/profile"><UserRound className="size-4" /> My profile</Link></DropdownMenuItem>
                <DropdownMenuItem onSelect={signOut}><LogOut className="size-4" /> Sign out</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <AnimatePresence mode="wait">
          <motion.main key={path} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.14 }} className="min-w-0 flex-1">
            {children}
          </motion.main>
        </AnimatePresence>
      </div>

      <GlobalSearch ws={ws} open={searchOpen} setOpen={setSearchOpen} />
      <KeyboardShortcut onOpen={() => setSearchOpen(true)} />
      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Help centre</DialogTitle>
            <DialogDescription>How work moves through {APP_NAME}.</DialogDescription>
          </DialogHeader>
          <ol className="list-decimal space-y-1.5 pl-5 text-[13px]">
            <li>Clients raise a service request and upload the listed documents.</li>
            <li>AI agents analyse the request and flag missing information.</li>
            <li>Admins review, quote, and assign a verified professional.</li>
            <li>Professionals deliver work and submit it for admin review.</li>
            <li>Approved work is delivered, invoiced and paid; payouts are created automatically.</li>
          </ol>
          <p className="text-[12.5px] text-muted-foreground">Press Ctrl K anywhere to search requests and pages.</p>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function KeyboardShortcut({ onOpen }: { onOpen: () => void }) {
  useKey(onOpen);
  return null;
}

function useKey(onOpen: () => void) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); onOpen(); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onOpen]);
}
