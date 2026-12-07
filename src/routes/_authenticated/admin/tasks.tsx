import { pageMeta } from "@/lib/page-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader, Pill } from "@/components/app/common";
import { useRequests } from "@/components/app/RequestsTable";
import { STATUS_LABEL, slaState, type RequestStatus } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/tasks")({
  head: () => pageMeta("Task board", "Task board in the Company Manager operations console for professional service delivery."),
  component: Page,
});

const COLS: { label: string; statuses: RequestStatus[] }[] = [
  { label: "Intake", statuses: ["new_request", "ai_analysis", "missing_documents", "under_admin_review"] },
  { label: "Ready", statuses: ["ready_for_assignment"] },
  { label: "Assigned", statuses: ["assigned", "accepted"] },
  { label: "In progress", statuses: ["in_progress", "revision_required"] },
  { label: "Review", statuses: ["submitted_for_review", "approved"] },
  { label: "Billing", statuses: ["delivered", "payment_pending"] },
  { label: "Done", statuses: ["completed"] },
];

function Page() {
  const { data = [] } = useRequests();
  return (
    <div>
      <PageHeader title="Task board" description="Work grouped by delivery stage." />
      <div className="flex gap-3 overflow-x-auto p-4 sm:p-6">
        {COLS.map((c) => {
          const items = data.filter((r) => c.statuses.includes(r.status));
          return (
            <div key={c.label} className="w-64 shrink-0 rounded-md border bg-muted/30">
              <div className="flex items-center justify-between border-b px-3 py-2 text-[12.5px] font-semibold">{c.label}<span className="text-muted-foreground">{items.length}</span></div>
              <div className="grid gap-2 p-2">
                {items.map((r) => { const s = slaState(r.sla_due, r.status); return (
                  <Link key={r.id} to="/admin/requests/$id" params={{ id: r.id }} className="grid gap-1 rounded-md border bg-card p-2 text-[12.5px] shadow-panel hover:border-primary/40">
                    <div className="flex justify-between gap-1 font-mono text-[11px] text-muted-foreground"><span>{r.task_code ?? r.ref_code}</span><span>{STATUS_LABEL[r.status]}</span></div>
                    <div className="font-medium">{r.title}</div>
                    <div className="flex items-center justify-between gap-1 text-muted-foreground"><span className="truncate">{r.vendors?.full_name ?? "Unassigned"}</span>{r.sla_due && <Pill tone={s.tone}>{s.label}</Pill>}</div>
                  </Link>
                ); })}
                {items.length === 0 && <div className="py-4 text-center text-[12px] text-muted-foreground">Empty</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
