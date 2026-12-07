import { useNavigate } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { vendorCompanyNames } from "@/lib/request-company-names";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DataTable } from "./DataTable";
import { Pill, StatusPill } from "./common";
import { requestPath } from "./nav";
import { ACTIVE_TASK_STATUSES, OPEN_STATUSES, STATUS_LABEL, STATUS_ORDER, fmtDate, slaState, type AppRole } from "@/lib/format";

export const requestsQuery = {
  queryKey: ["requests"],
  queryFn: async () => {
    const [{ data, error }, names] = await Promise.all([supabase.from("service_requests")
      .select("id, ref_code, task_code, title, status, priority, urgency, sla_due, progress, created_at, client_id, company_id, assigned_vendor_id, vendor_fee, services(name), companies(legal_name), vendors(full_name)")
      .is("deleted_at", null).order("created_at", { ascending: false }).limit(1000), vendorCompanyNames()]);
    if (error) throw error;
    return (data ?? []).map((r) => {
      const name = r.company_id ? names.get(r.company_id) : undefined;
      return { ...r, companies: r.companies ?? (name ? { legal_name: name } : null) };
    });
  },
};

export function useRequests() { return useQuery(requestsQuery); }
export type RequestRow = NonNullable<ReturnType<typeof useRequests>["data"]>[number];

export function RequestsTable({ role, rows, showViews = true }: { role: AppRole; rows: RequestRow[]; showViews?: boolean }) {
  const navigate = useNavigate();
  const views = role === "vendor"
    ? [
        { key: "active", label: "Active", filter: (r: RequestRow) => ACTIVE_TASK_STATUSES.includes(r.status) },
        { key: "new", label: "New offers", filter: (r: RequestRow) => r.status === "assigned" },
        { key: "done", label: "Done", filter: (r: RequestRow) => !ACTIVE_TASK_STATUSES.includes(r.status) },
        { key: "all", label: "All", filter: () => true },
      ]
    : [
        { key: "open", label: "Open", filter: (r: RequestRow) => OPEN_STATUSES.includes(r.status) },
        { key: "all", label: "All", filter: () => true },
        { key: "done", label: "Completed", filter: (r: RequestRow) => r.status === "completed" },
        { key: "cancelled", label: "Cancelled", filter: (r: RequestRow) => r.status === "cancelled" },
      ];
  return (
    <DataTable<RequestRow>
      rows={rows}
      getId={(r) => r.id}
      exportName="requests"
      {...(showViews ? { views } : {})}
      filters={[{ key: "status", label: "Status", options: STATUS_ORDER.map((s) => ({ value: s, label: STATUS_LABEL[s] })), get: (r) => r.status }]}
      onRowClick={(r) => navigate({ to: requestPath(role), params: { id: r.id } })}
      emptyText={role === "client" ? "No requests yet. Create one from “New request”." : "Nothing here yet."}
      columns={[
        { key: "ref", header: "Ref", cell: (r) => <span className="font-mono text-[12px]">{role === "vendor" ? r.task_code ?? r.ref_code : r.ref_code}</span>, text: (r) => `${r.ref_code} ${r.task_code ?? ""}`, sort: (r) => r.created_at },
        { key: "title", header: "Title", cell: (r) => <span className="font-medium">{r.title}</span>, text: (r) => r.title, sort: (r) => r.title },
        { key: "service", header: "Service", cell: (r) => r.services?.name ?? "—", text: (r) => r.services?.name ?? "" },
        ...(role === "admin" ? [
          { key: "client", header: "Client", cell: (r: RequestRow) => r.companies?.legal_name ?? "—", text: (r: RequestRow) => r.companies?.legal_name ?? "" },
          { key: "vendor", header: "Professional", cell: (r: RequestRow) => r.vendors?.full_name ?? <span className="text-muted-foreground">Unassigned</span>, text: (r: RequestRow) => r.vendors?.full_name ?? "" },
        ] : []),
        { key: "status", header: "Status", cell: (r) => <StatusPill status={r.status} />, sort: (r) => STATUS_ORDER.indexOf(r.status) },
        { key: "due", header: "Due", cell: (r) => { const s = slaState(r.sla_due, r.status); return <span className="flex items-center gap-1">{fmtDate(r.sla_due)} {r.sla_due && <Pill tone={s.tone}>{s.label}</Pill>}</span>; }, sort: (r) => r.sla_due ?? "9999" },
        ...(role === "vendor" ? [{ key: "view", header: "View", cell: (r: RequestRow) => <Button asChild size="sm" variant="outline"><Link to="/vendor/tasks/$id" params={{ id: r.id }} onClick={(e) => e.stopPropagation()}><Eye className="size-3.5" />View</Link></Button> }] : []),
      ]}
    />
  );
}
