import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Building2, Check, Eye, LayoutGrid, List, Search, CalendarDays, BriefcaseBusiness } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { companyInitials, isActiveAssignment, isFirmIncoming, isVendorAssignment } from "@/lib/vendor-requests";
import { fmtDate, slaState } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Empty, Loading, Pill, StatusPill } from "./common";
import { RequestsTable, useRequests, type RequestRow } from "./RequestsTable";

export function VendorRequests({ mode }: { mode: "firm" | "assignments" }) {
  const { data: rows = [], isLoading, error } = useRequests();
  const [view, setView] = useState("active");
  const [layout, setLayout] = useState<"cards" | "list">("cards");
  const [search, setSearch] = useState("");
  const qc = useQueryClient();
  const navigate = useNavigate();
  const activate = useMutation({
    mutationFn: async (r: RequestRow) => {
      const { error } = await supabase.rpc("vendor_update_task", { _request: r.id, _to: "accepted", _progress: r.progress });
      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["requests"] });
      await qc.invalidateQueries({ queryKey: ["request"] });
      toast.success("Request activated and moved to Assignments");
      await navigate({ to: "/vendor/tasks" });
    },
    onError: (e) => toast.error(e.message),
  });
  const incoming = rows.filter((r) => isFirmIncoming(r.status));
  const assignments = rows.filter((r) => isVendorAssignment(r.status));
  const tabs = mode === "firm"
    ? [{ key: "active", label: "Incoming", rows: incoming }, { key: "accepted", label: "Active", rows: assignments.filter((r) => isActiveAssignment(r.status)) }]
    : [{ key: "active", label: "Active", rows: assignments.filter((r) => isActiveAssignment(r.status)) }, { key: "completed", label: "Completed", rows: assignments.filter((r) => r.status === "completed") }, { key: "all", label: "All", rows: assignments }];
  const needle = search.trim().toLowerCase();
  const visible = (tabs.find((t) => t.key === view)?.rows ?? []).filter((r) => [r.title, r.companies?.legal_name, r.services?.name, r.ref_code, r.task_code].some((s) => s?.toLowerCase().includes(needle)));
  if (isLoading) return <Loading />;
  if (error) return <Empty title="Requests could not be loaded."><Button variant="outline" onClick={() => qc.invalidateQueries({ queryKey: ["requests"] })}>Try again</Button></Empty>;
  return <div className="min-w-0">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b pb-3">
      <div className="flex flex-wrap gap-1" role="tablist" aria-label={mode === "firm" ? "Firm requests" : "Assignment status"}>
        {tabs.map((t) => <Button key={t.key} role="tab" aria-selected={view === t.key} variant={view === t.key ? "secondary" : "ghost"} size="sm" onClick={() => setView(t.key)}>{t.label}<span className="text-muted-foreground tabular-nums">{t.rows.length}</span></Button>)}
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1"><Search className="pointer-events-none absolute left-2 top-2.5 size-3.5 text-muted-foreground" /><Input aria-label="Search company or service" placeholder="Search company or service" className="h-8 pl-7 sm:w-60" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <div className="flex shrink-0 gap-1" role="group" aria-label="View options">
          <Button size="icon" className="size-8" variant={layout === "cards" ? "secondary" : "outline"} title="Card view" aria-label="Card view" aria-pressed={layout === "cards"} onClick={() => setLayout("cards")}><LayoutGrid /></Button>
          <Button size="icon" className="size-8" variant={layout === "list" ? "secondary" : "outline"} title="List view" aria-label="List view" aria-pressed={layout === "list"} onClick={() => setLayout("list")}><List /></Button>
        </div>
      </div>
    </div>
    {visible.length === 0 ? <Empty title={mode === "firm" && view === "active" ? "No incoming firm requests." : "No assignments in this view."} /> : layout === "list" ? <RequestsTable role="vendor" rows={visible} showViews={false} /> :
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visible.map((r) => {
          const company = r.companies?.legal_name ?? "Company";
          const sla = slaState(r.sla_due, r.status);
          return <article key={r.id} className="flex min-w-0 flex-col overflow-hidden rounded-md border bg-card shadow-panel">
            <div className="flex items-center gap-3 border-b p-4">
              <span role="img" aria-label={`${company} company mark`} className="grid size-11 shrink-0 place-items-center rounded-md border border-primary/20 bg-accent text-sm font-bold text-primary">{r.companies?.legal_name ? companyInitials(company) : <Building2 className="size-5" />}</span>
              <div className="min-w-0 flex-1"><h2 className="break-words text-sm font-semibold">{company}</h2><div className="mt-1 break-all font-mono text-[11px] text-muted-foreground">{r.task_code ?? r.ref_code}</div></div>
            </div>
            <div className="flex flex-1 flex-col gap-3 p-4">
              <div className="flex items-start gap-2 text-primary"><BriefcaseBusiness className="mt-0.5 size-4 shrink-0" /><span className="break-words text-[13px] font-semibold">{r.services?.name ?? "Custom service"}</span></div>
              <p className="break-words text-[13px] text-foreground">{r.title}</p>
              <div className="flex flex-wrap gap-2"><StatusPill status={r.status} /><Pill tone={sla.tone}>{sla.label}</Pill></div>
              <div className="mt-auto flex items-center gap-2 text-xs text-muted-foreground"><CalendarDays className="size-3.5" />Due {fmtDate(r.sla_due)}</div>
              {!isFirmIncoming(r.status) && <div><div className="mb-1 flex justify-between text-[11px] text-muted-foreground"><span>Progress</span><span>{r.progress}%</span></div><Progress value={r.progress} /></div>}
            </div>
            <div className={cn("flex flex-wrap items-center gap-2 border-t bg-muted/30 px-4 py-3", !isFirmIncoming(r.status) && "justify-end")}>
              <Button asChild variant="outline" size="sm"><Link to="/vendor/tasks/$id" params={{ id: r.id }}><Eye className="size-3.5" />View</Link></Button>
              {isFirmIncoming(r.status) && <Button size="sm" className="ml-auto" disabled={activate.isPending} onClick={() => activate.mutate(r)}><Check className="size-3.5" />{activate.isPending && activate.variables?.id === r.id ? "Activating…" : "Activate"}</Button>}
            </div>
          </article>;
        })}
      </div>}
  </div>;
}