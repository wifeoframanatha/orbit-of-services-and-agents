import { pageMeta } from "@/lib/page-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ClipboardList, Receipt, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, Panel, Stat } from "@/components/app/common";
import { ClaimAdmin } from "@/components/app/ClaimAdmin";
import { RequestsTable, useRequests } from "@/components/app/RequestsTable";
import { Button } from "@/components/ui/button";
import { OPEN_STATUSES, money } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/client/")({
  head: () => pageMeta("Client dashboard", "Client dashboard in the Company Manager client portal for professional service delivery."),
  component: Page,
});

function Page() {
  const { data: rows = [] } = useRequests();
  const { data: extra } = useQuery({
    queryKey: ["client-extra"],
    queryFn: async () => {
      const [inv, co] = await Promise.all([supabase.from("invoices").select("amount, tax_amount, status"), supabase.from("companies").select("id").maybeSingle()]);
      return { due: (inv.data ?? []).filter((i) => i.status === "unpaid").reduce((s, i) => s + Number(i.amount) + Number(i.tax_amount), 0), hasCompany: !!co.data };
    },
  });
  const open = rows.filter((r) => OPEN_STATUSES.includes(r.status));
  return (
    <div>
      <PageHeader title="Dashboard" description="Your requests, documents and payments in one place." actions={<Button asChild size="sm"><Link to="/client/new">New request</Link></Button>} />
      <div className="grid gap-4 p-4 sm:p-6">
        <ClaimAdmin />
        {extra && !extra.hasCompany && (
          <div className="grid gap-2 rounded-md border border-warning/30 bg-warning-soft p-3 text-[13px] sm:flex sm:items-center sm:justify-between">
            <span>Add your company details so we can start work on your requests.</span>
            <Button asChild size="sm" variant="outline"><Link to="/client/company">Add company</Link></Button>
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat label="Open requests" value={open.length} icon={<ClipboardList className="size-4" />} />
          <Stat label="Completed" value={rows.filter((r) => r.status === "completed").length} tone="success" icon={<CheckCircle2 className="size-4" />} />
          <Stat label="Amount due" value={money(extra?.due ?? 0)} tone="warning" icon={<Receipt className="size-4" />} />
        </div>
        <Panel title="Recent requests" bodyClassName="p-0"><RequestsTable role="client" rows={rows.slice(0, 20)} /></Panel>
      </div>
    </div>
  );
}
