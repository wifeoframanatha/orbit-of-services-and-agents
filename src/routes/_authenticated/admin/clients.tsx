import { pageMeta } from "@/lib/page-meta";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, StatusPill } from "@/components/app/common";
import { DataTable } from "@/components/app/DataTable";
import { fmtDate } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/clients")({
  head: () => pageMeta("Clients", "Clients in the Company Manager operations console for professional service delivery."),
  component: Page,
});

function Page() {
  const qc = useQueryClient();
  const { data = [] } = useQuery({
    queryKey: ["admin-clients"],
    queryFn: async () => {
      const [roles, profiles, companies] = await Promise.all([
        supabase.from("user_roles").select("user_id").eq("role", "client"),
        supabase.from("profiles").select("id, full_name, email, phone, created_at"),
        supabase.from("companies").select("*"),
      ]);
      const ids = new Set((roles.data ?? []).map((r) => r.user_id));
      return (profiles.data ?? []).filter((p) => ids.has(p.id)).map((p) => ({ ...p, company: (companies.data ?? []).find((c) => c.owner_id === p.id) ?? null }));
    },
  });
  const verify = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => { const { error } = await supabase.from("companies").update({ verification_status: status }).eq("id", id); if (error) throw error; },
    onSuccess: () => { toast.success("Updated"); qc.invalidateQueries({ queryKey: ["admin-clients"] }); },
    onError: (e) => toast.error(e.message),
  });
  type R = (typeof data)[number];
  return (
    <div>
      <PageHeader title="Clients" description="Client accounts and their company verification." />
      <div className="p-4 sm:p-6">
        <DataTable<R>
          rows={data} getId={(r) => r.id} exportName="clients"
          columns={[
            { key: "name", header: "Name", cell: (r) => <span className="font-medium">{r.full_name || "—"}</span>, text: (r) => r.full_name ?? "", sort: (r) => r.full_name ?? "" },
            { key: "email", header: "Email", cell: (r) => r.email, text: (r) => r.email ?? "" },
            { key: "company", header: "Company", cell: (r) => r.company?.legal_name ?? <span className="text-muted-foreground">Not added</span>, text: (r) => r.company?.legal_name ?? "" },
            { key: "gst", header: "GSTIN", cell: (r) => r.company?.gstin ?? "—" },
            { key: "ver", header: "Verification", cell: (r) => r.company ? <StatusPill status={r.company.verification_status} /> : "—" },
            { key: "joined", header: "Joined", cell: (r) => fmtDate(r.created_at), sort: (r) => r.created_at },
          ]}
          rowActions={(r) => r.company ? [
            { label: "Mark verified", onSelect: () => verify.mutate({ id: r.company!.id, status: "verified" }) },
            { label: "Reject", destructive: true, onSelect: () => verify.mutate({ id: r.company!.id, status: "rejected" }) },
          ] : []}
        />
      </div>
    </div>
  );
}
