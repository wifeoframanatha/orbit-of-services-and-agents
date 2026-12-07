import { pageMeta } from "@/lib/page-meta";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/app/common";
import { DataTable } from "@/components/app/DataTable";
import { fmtDateTime } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/audit")({
  head: () => pageMeta("Audit log", "Audit log in the Company Manager operations console for professional service delivery."),
  component: Page,
});

function Page() {
  const { data = [] } = useQuery({
    queryKey: ["audit"],
    queryFn: async () => {
      const [a, p] = await Promise.all([
        supabase.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(1000),
        supabase.from("profiles").select("id, full_name, email"),
      ]);
      return (a.data ?? []).map((x) => ({ ...x, actor: (p.data ?? []).find((u) => u.id === x.actor_id) }));
    },
  });
  type R = (typeof data)[number];
  return (
    <div>
      <PageHeader title="Audit log" description="Every important action, who did it and when." />
      <div className="p-4 sm:p-6">
        <DataTable<R> rows={data} getId={(r) => r.id} exportName="audit"
          columns={[
            { key: "at", header: "When", cell: (r) => fmtDateTime(r.created_at), sort: (r) => r.created_at },
            { key: "who", header: "By", cell: (r) => r.actor?.full_name || r.actor?.email || "System", text: (r) => r.actor?.email ?? "" },
            { key: "act", header: "Action", cell: (r) => <span className="font-mono text-[12px]">{r.action}</span>, text: (r) => r.action },
            { key: "ent", header: "Record", cell: (r) => r.entity, text: (r) => r.entity },
            { key: "det", header: "Details", cell: (r) => <span className="text-muted-foreground">{r.details ? JSON.stringify(r.details) : ""}</span> },
          ]} />
      </div>
    </div>
  );
}
