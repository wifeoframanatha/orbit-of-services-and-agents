import { pageMeta } from "@/lib/page-meta";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, Stat, StatusPill } from "@/components/app/common";
import { DataTable } from "@/components/app/DataTable";
import { fmtDate, money } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/vendor/earnings")({
  head: () => pageMeta("Earnings", "Earnings in the Company Manager delivery workspace for professional service delivery."),
  component: Page,
});

function Page() {
  const { data = [] } = useQuery({ queryKey: ["vendor-payouts"], queryFn: async () => (await supabase.from("vendor_payouts").select("*, service_requests(task_code, ref_code, title)").order("created_at", { ascending: false })).data ?? [] });
  type P = (typeof data)[number];
  const sum = (xs: P[]) => xs.reduce((s, p) => s + Number(p.net_amount), 0);
  return (
    <div>
      <PageHeader title="Earnings" description="Payouts for completed and paid work, after platform commission." />
      <div className="grid gap-4 p-4 sm:p-6">
        <div className="grid gap-3 sm:grid-cols-2">
          <Stat label="Paid out" value={money(sum(data.filter((p) => p.status === "paid")))} tone="success" />
          <Stat label="Pending payout" value={money(sum(data.filter((p) => p.status === "pending")))} tone="warning" />
        </div>
        <DataTable<P> rows={data} getId={(r) => r.id} exportName="earnings" emptyText="No payouts yet."
          columns={[
            { key: "t", header: "Task", cell: (r) => `${r.service_requests?.task_code ?? r.service_requests?.ref_code ?? ""} · ${r.service_requests?.title ?? ""}`, text: (r) => r.service_requests?.title ?? "" },
            { key: "g", header: "Fee", cell: (r) => money(r.gross_amount) },
            { key: "c", header: "Commission", cell: (r) => `${money(r.commission_amount)} (${r.commission_pct}%)` },
            { key: "n", header: "You receive", cell: (r) => <span className="font-medium">{money(r.net_amount)}</span>, sort: (r) => Number(r.net_amount) },
            { key: "s", header: "Status", cell: (r) => <StatusPill status={r.status} /> },
            { key: "d", header: "Date", cell: (r) => fmtDate(r.paid_at ?? r.created_at), sort: (r) => r.created_at },
          ]} />
      </div>
    </div>
  );
}
