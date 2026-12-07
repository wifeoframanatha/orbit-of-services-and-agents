import { pageMeta } from "@/lib/page-meta";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, Panel, Pill, StatusPill } from "@/components/app/common";
import { DataTable } from "@/components/app/DataTable";
import { AgentPanel } from "@/components/app/RequestDetail";
import { Switch } from "@/components/ui/switch";
import { fmtDateTime } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/ai")({
  head: () => pageMeta("AI control centre", "AI control centre in the Company Manager operations console for professional service delivery."),
  component: Page,
});

function Page() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["ai-admin"],
    queryFn: async () => {
      const [a, l] = await Promise.all([
        supabase.from("ai_agents").select("*").order("sort"),
        supabase.from("ai_execution_logs").select("*, service_requests(ref_code)").order("created_at", { ascending: false }).limit(200),
      ]);
      return { agents: a.data ?? [], logs: l.data ?? [] };
    },
  });
  const mut = useMutation({
    mutationFn: async (fn: () => PromiseLike<{ error: { message: string } | null }>) => { const { error } = await fn(); if (error) throw new Error(error.message); },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["ai-admin"] }); qc.invalidateQueries({ queryKey: ["agents"] }); },
    onError: (e) => toast.error(e.message),
  });
  const logs = data?.logs ?? [];
  type L = (typeof logs)[number];
  return (
    <div>
      <PageHeader title="AI control centre" description="Turn agents on or off, test them and review what they produced." />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="grid min-w-0 gap-4">
          <Panel title="Agents">
            <ul className="divide-y text-[13px]">
              {(data?.agents ?? []).map((a) => (
                <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2">
                  <div className="min-w-0"><div className="font-medium">{a.code} · {a.name}</div><div className="text-muted-foreground">{a.description}</div><div className="mt-1 flex gap-1">{a.allowed_roles.map((r) => <Pill key={r}>{r}</Pill>)}</div></div>
                  <Switch checked={a.enabled} onCheckedChange={(v) => mut.mutate(() => supabase.from("ai_agents").update({ enabled: v }).eq("id", a.id))} aria-label={`Enable ${a.name}`} />
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="Run history" bodyClassName="p-0">
            <DataTable<L> rows={logs} getId={(r) => r.id} exportName="ai-logs"
              columns={[
                { key: "at", header: "When", cell: (r) => fmtDateTime(r.created_at), sort: (r) => r.created_at },
                { key: "ag", header: "Agent", cell: (r) => r.agent_code, text: (r) => r.agent_code },
                { key: "rq", header: "Request", cell: (r) => r.service_requests?.ref_code ?? "General" },
                { key: "st", header: "Status", cell: (r) => <StatusPill status={r.status} /> },
                { key: "rv", header: "Review", cell: (r) => <StatusPill status={r.review_status} /> },
                { key: "out", header: "Output", cell: (r) => <span className="line-clamp-2 max-w-md text-muted-foreground">{r.error ?? String((r.output as { text?: string } | null)?.text ?? "")}</span> },
              ]}
              rowActions={(r) => [
                { label: "Approve output", onSelect: () => mut.mutate(() => supabase.from("ai_execution_logs").update({ review_status: "approved", reviewed_at: new Date().toISOString() }).eq("id", r.id)) },
                { label: "Reject output", destructive: true, onSelect: () => mut.mutate(() => supabase.from("ai_execution_logs").update({ review_status: "rejected", reviewed_at: new Date().toISOString() }).eq("id", r.id)) },
              ]} />
          </Panel>
        </div>
        <div><AgentPanel role="admin" requestId={null} onDone={() => qc.invalidateQueries({ queryKey: ["ai-admin"] })} /></div>
      </div>
    </div>
  );
}
