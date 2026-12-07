import { pageMeta } from "@/lib/page-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, StatusPill } from "@/components/app/common";
import { DataTable } from "@/components/app/DataTable";
import { Button } from "@/components/ui/button";
import { fmtDate, money } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/client/invoices")({
  head: () => pageMeta("Invoices & payments", "Invoices & payments in the Company Manager client portal for professional service delivery."),
  component: Page,
});

function Page() {
  const qc = useQueryClient();
  const { data = [] } = useQuery({ queryKey: ["client-invoices"], queryFn: async () => (await supabase.from("invoices").select("*, service_requests(ref_code, title)").order("created_at", { ascending: false })).data ?? [] });
  const pay = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.rpc("client_pay_invoice", { _invoice: id, _mode: "test" }); if (error) throw error; },
    onSuccess: () => { toast.success("Payment recorded"); qc.invalidateQueries(); },
    onError: (e) => toast.error(e.message),
  });
  type I = (typeof data)[number];
  return (
    <div>
      <PageHeader title="Invoices & payments" description="Payments are recorded in test mode until online payments are switched on." />
      <div className="p-4 sm:p-6">
        <DataTable<I> rows={data} getId={(r) => r.id} exportName="invoices" emptyText="No invoices yet."
          columns={[
            { key: "no", header: "Invoice", cell: (r) => <span className="font-mono text-[12px]">{r.invoice_no}</span>, text: (r) => r.invoice_no, sort: (r) => r.created_at },
            { key: "req", header: "Request", cell: (r) => <Link to="/client/requests/$id" params={{ id: r.request_id }} className="text-primary hover:underline">{r.service_requests?.title}</Link>, text: (r) => r.service_requests?.title ?? "" },
            { key: "amt", header: "Amount", cell: (r) => money(r.amount) },
            { key: "tax", header: "GST", cell: (r) => money(r.tax_amount) },
            { key: "tot", header: "Total", cell: (r) => <span className="font-medium">{money(Number(r.amount) + Number(r.tax_amount))}</span> },
            { key: "due", header: "Due", cell: (r) => fmtDate(r.due_date) },
            { key: "st", header: "Status", cell: (r) => <StatusPill status={r.status} /> },
            { key: "pay", header: "", cell: (r) => r.status === "unpaid" ? <Button size="sm" className="h-7" disabled={pay.isPending} onClick={(e) => { e.stopPropagation(); if (confirm(`Pay ${money(Number(r.amount) + Number(r.tax_amount))}?`)) pay.mutate(r.id); }}>Pay now</Button> : <span className="text-muted-foreground">{r.payment_ref}</span> },
          ]} />
      </div>
    </div>
  );
}
