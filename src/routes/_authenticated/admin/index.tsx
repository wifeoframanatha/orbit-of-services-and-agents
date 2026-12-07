import { pageMeta } from "@/lib/page-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, ClipboardList, Users, Wallet } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, Panel, Stat } from "@/components/app/common";
import { RequestsTable, useRequests } from "@/components/app/RequestsTable";
import { OPEN_STATUSES, isOverdue, money } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => pageMeta("Operations dashboard", "Operations dashboard in the Company Manager operations console for professional service delivery."),
  component: Page,
});

function Page() {
  const { data: rows = [] } = useRequests();
  const { data: fin } = useQuery({
    queryKey: ["admin-fin"],
    queryFn: async () => {
      const [inv, v] = await Promise.all([
        supabase.from("invoices").select("amount, tax_amount, status"),
        supabase.from("vendors").select("id, verification_status"),
      ]);
      const paid = (inv.data ?? []).filter((i) => i.status === "paid").reduce((s, i) => s + Number(i.amount) + Number(i.tax_amount), 0);
      const due = (inv.data ?? []).filter((i) => i.status === "unpaid").reduce((s, i) => s + Number(i.amount) + Number(i.tax_amount), 0);
      return { paid, due, vendors: v.data?.length ?? 0, pendingVendors: (v.data ?? []).filter((x) => x.verification_status === "pending").length };
    },
  });
  const open = rows.filter((r) => OPEN_STATUSES.includes(r.status));
  const overdue = rows.filter((r) => isOverdue(r.sla_due, r.status));
  const review = rows.filter((r) => ["under_admin_review", "submitted_for_review", "new_request"].includes(r.status));
  return (
    <div>
      <PageHeader title="Operations dashboard" description="Everything that needs attention across clients and professionals." />
      <div className="grid gap-4 p-4 sm:p-6">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Open requests" value={open.length} hint={`${review.length} need review`} icon={<ClipboardList className="size-4" />} />
          <Stat label="Overdue" value={overdue.length} tone={overdue.length ? "danger" : "success"} icon={<AlertTriangle className="size-4" />} />
          <Stat label="Professionals" value={fin?.vendors ?? 0} hint={`${fin?.pendingVendors ?? 0} awaiting verification`} tone="info" icon={<Users className="size-4" />} />
          <Stat label="Collected" value={money(fin?.paid ?? 0)} hint={`${money(fin?.due ?? 0)} outstanding`} tone="success" icon={<Wallet className="size-4" />} />
        </div>
        <Panel title="Needs your review" actions={<Link to="/admin/requests" className="text-[12px] text-primary hover:underline">All requests</Link>} bodyClassName="p-0">
          <RequestsTable role="admin" rows={review} />
        </Panel>
      </div>
    </div>
  );
}
