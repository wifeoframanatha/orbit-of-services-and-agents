import { pageMeta } from "@/lib/page-meta";
import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, Panel, StatusPill } from "@/components/app/common";
import { useRequests } from "@/components/app/RequestsTable";
import { STATUS_ORDER } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/workflows")({
  head: () => pageMeta("Workflows", "Workflows in the Company Manager operations console for professional service delivery."),
  component: Page,
});

const WHO: Record<string, string> = {
  new_request: "Client submits; admin is notified", ai_analysis: "AI agent A01 reviews the requirement", missing_documents: "Client uploads the missing files",
  under_admin_review: "Admin checks scope and documents", ready_for_assignment: "Admin picks a professional (task code is issued)", assigned: "Professional accepts or declines",
  accepted: "Professional starts work", in_progress: "Professional works and uploads deliverables", submitted_for_review: "Admin reviews the deliverables",
  revision_required: "Professional fixes and resubmits", approved: "Admin approves the work", delivered: "Deliverables are released to the client",
  payment_pending: "Client pays the invoice", completed: "Payout to professional is created", cancelled: "Closed without delivery",
};

function Page() {
  const { data = [] } = useRequests();
  return (
    <div>
      <PageHeader title="Workflows" description="The delivery pipeline every request follows, with live counts." />
      <div className="p-4 sm:p-6">
        <Panel title="Service delivery workflow">
          <ol className="grid gap-2 text-[13px]">
            {STATUS_ORDER.map((s, i) => (
              <li key={s} className="grid grid-cols-[2rem_12rem_minmax(0,1fr)_3rem] items-center gap-2 rounded-md border p-2">
                <span className="text-muted-foreground">{i + 1}</span><StatusPill status={s} /><span className="text-muted-foreground">{WHO[s]}</span>
                <span className="text-right font-semibold tabular-nums">{data.filter((r) => r.status === s).length}</span>
              </li>
            ))}
          </ol>
        </Panel>
      </div>
    </div>
  );
}
