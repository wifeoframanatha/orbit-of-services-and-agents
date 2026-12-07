import { pageMeta } from "@/lib/page-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, Panel, Stat, StatusPill } from "@/components/app/common";
import { DataTable } from "@/components/app/DataTable";
import { fmtDate, money } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/finance")({
  head: () => pageMeta("Invoices & payouts", "Invoices & payouts in the Company Manager operations console for professional service delivery."),
  component: Page,
});

function Page() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["admin-finance"],
    queryFn: async () => {
      const [i, p] = await Promise.all([
        supabase.from("invoices").select("*, service_requests(ref_code, title)").order("created_at", { ascending: false }),
        supabase.from("vendor_payouts").select("*, vendors(full_name), service_requests(ref_code, task_code)").order("created_at", { ascending: false }),
      ]);
      return { invoices: i.data ?? [], payouts: p.data ?? [] };
    },
  });
  const payout = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("vendor_payouts").update({ status: "paid", paid_at: new Date().toISOString() }).eq("id", id); if (error) throw error; },
    onSuccess: () => { toast.success("Payout marked paid"); qc.invalidateQueries({ queryKey: ["admin-finance"] }); },
    onError: (e) => toast.error(e.message),
  });
  const invoices = data?.invoices ?? [];
  const payouts = data?.payouts ?? [];
  type I = (typeof invoices)[number]; type P = (typeof payouts)[number];
  const total = (xs: I[]) => xs.reduce((s, i) => s + Number(i.amount) + Number(i.tax_amount), 0);
  return (
    <div>
      <PageHeader title="Invoices & payouts" description="Client billing, collections and professional payouts." />
      <div className="grid gap-4 p-4 sm:p-6">
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat label="Collected" value={money(total(invoices.filter((i) => i.status === "paid")))} tone="success" />
          <Stat label="Outstanding" value={money(total(invoices.filter((i) => i.status === "unpaid")))} tone="warning" />
          <Stat label="Commission earned" value={money(payouts.reduce((s, p) => s + Number(p.commission_amount), 0))} />
        </div>
        <Panel title="Invoices" bodyClassName="p-0">
          <DataTable<I> rows={invoices} getId={(r) => r.id} exportName="invoices"
            views={[{ key: "all", label: "All", filter: () => true }, { key: "unpaid", label: "Unpaid", filter: (r) => r.status === "unpaid" }, { key: "paid", label: "Paid", filter: (r) => r.status === "paid" }]}
            columns={[
              { key: "no", header: "Invoice", cell: (r) => <span className="font-mono text-[12px]">{r.invoice_no}</span>, text: (r) => r.invoice_no, sort: (r) => r.created_at },
              { key: "req", header: "Request", cell: (r) => <Link to="/admin/requests/$id" params={{ id: r.request_id }} className="text-primary hover:underline">{r.service_requests?.ref_code}</Link>, text: (r) => r.service_requests?.title ?? "" },
              { key: "amt", header: "Total", cell: (r) => money(Number(r.amount) + Number(r.tax_amount)), sort: (r) => Number(r.amount) },
              { key: "due", header: "Due", cell: (r) => fmtDate(r.due_date) },
              { key: "st", header: "Status", cell: (r) => <StatusPill status={r.status} /> },
              { key: "ref", header: "Payment ref", cell: (r) => r.payment_ref ?? "—" },
            ]} />
        </Panel>
        <Panel title="Professional payouts" bodyClassName="p-0">
          <DataTable<P> rows={payouts} getId={(r) => r.id} exportName="payouts"
            columns={[
              { key: "v", header: "Professional", cell: (r) => r.vendors?.full_name ?? "—", text: (r) => r.vendors?.full_name ?? "" },
              { key: "t", header: "Task", cell: (r) => r.service_requests?.task_code ?? r.service_requests?.ref_code ?? "—" },
              { key: "g", header: "Gross", cell: (r) => money(r.gross_amount) },
              { key: "c", header: "Commission", cell: (r) => `${money(r.commission_amount)} (${r.commission_pct}%)` },
              { key: "n", header: "Net payable", cell: (r) => <span className="font-medium">{money(r.net_amount)}</span> },
              { key: "s", header: "Status", cell: (r) => <StatusPill status={r.status} /> },
            ]}
            rowActions={(r) => r.status === "pending" ? [{ label: "Mark paid", onSelect: () => payout.mutate(r.id) }] : []} />
        </Panel>
      </div>
    </div>
  );
}
