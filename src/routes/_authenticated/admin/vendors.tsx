import { pageMeta } from "@/lib/page-meta";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, StatusPill, Panel, Pill } from "@/components/app/common";
import { DataTable } from "@/components/app/DataTable";
import { openFile } from "@/components/app/RequestDetail";
import { Button } from "@/components/ui/button";
import { fmtDate } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/vendors")({
  head: () => pageMeta("Professionals", "Professionals in the Company Manager operations console for professional service delivery."),
  component: Page,
});

function Page() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["admin-vendors"],
    queryFn: async () => {
      const [v, loads, creds] = await Promise.all([
        supabase.from("vendors").select("*").order("created_at", { ascending: false }),
        supabase.rpc("vendor_workloads"),
        supabase.from("vendor_credentials").select("*, vendors(full_name)").order("created_at", { ascending: false }),
      ]);
      return { vendors: (v.data ?? []).map((x) => ({ ...x, load: (loads.data ?? []).find((l) => l.vendor_id === x.id) })), creds: creds.data ?? [] };
    },
  });
  const upd = useMutation({
    mutationFn: async (fn: () => PromiseLike<{ error: { message: string } | null }>) => { const { error } = await fn(); if (error) throw new Error(error.message); },
    onSuccess: () => { toast.success("Updated"); qc.invalidateQueries({ queryKey: ["admin-vendors"] }); },
    onError: (e) => toast.error(e.message),
  });
  const vendors = data?.vendors ?? [];
  type V = (typeof vendors)[number];
  const pendingCreds = (data?.creds ?? []).filter((c) => c.status === "pending");
  return (
    <div>
      <PageHeader title="Professionals" description="Verify CAs, CSs, tax practitioners and advocates and watch their workload." />
      <div className="grid gap-4 p-4 sm:p-6">
        <DataTable<V>
          rows={vendors} getId={(r) => r.id} exportName="professionals"
          views={[{ key: "all", label: "All", filter: () => true }, { key: "pending", label: "Pending", filter: (r) => r.verification_status === "pending" }, { key: "verified", label: "Verified", filter: (r) => r.verification_status === "verified" }]}
          columns={[
            { key: "name", header: "Name", cell: (r) => <span className="font-medium">{r.full_name || "—"}</span>, text: (r) => `${r.full_name} ${r.email ?? ""}`, sort: (r) => r.full_name },
            { key: "cat", header: "Category", cell: (r) => r.category },
            { key: "exp", header: "Experience", cell: (r) => `${r.experience_years} yrs`, sort: (r) => r.experience_years },
            { key: "avail", header: "Availability", cell: (r) => <StatusPill status={r.availability} /> },
            { key: "load", header: "Active / capacity", cell: (r) => `${r.load?.active_tasks ?? 0} / ${r.max_capacity}`, sort: (r) => Number(r.load?.active_tasks ?? 0) },
            { key: "done", header: "Completed", cell: (r) => String(r.load?.completed_tasks ?? 0) },
            { key: "ver", header: "Verification", cell: (r) => <StatusPill status={r.verification_status} /> },
          ]}
          rowActions={(r) => [
            { label: "Mark verified", onSelect: () => upd.mutate(() => supabase.from("vendors").update({ verification_status: "verified" }).eq("id", r.id)) },
            { label: "Reject", destructive: true, onSelect: () => upd.mutate(() => supabase.from("vendors").update({ verification_status: "rejected" }).eq("id", r.id)) },
          ]}
        />
        <Panel title={`Credentials awaiting review (${pendingCreds.length})`}>
          {pendingCreds.length === 0 ? <p className="text-[13px] text-muted-foreground">Nothing to review.</p> : (
            <ul className="divide-y text-[13px]">
              {pendingCreds.map((c) => (
                <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2">
                  <div className="min-w-0"><div className="font-medium">{c.title}</div><div className="text-muted-foreground">{c.vendors?.full_name} · expires {fmtDate(c.expires_on)}</div></div>
                  <div className="flex gap-1">
                    {c.file_path && <Button size="sm" variant="ghost" className="h-7" onClick={() => openFile(c.file_path!)}>View</Button>}
                    <Button size="sm" variant="outline" className="h-7" onClick={() => upd.mutate(() => supabase.from("vendor_credentials").update({ status: "verified" }).eq("id", c.id))}>Approve</Button>
                    <Button size="sm" variant="ghost" className="h-7" onClick={() => upd.mutate(() => supabase.from("vendor_credentials").update({ status: "rejected" }).eq("id", c.id))}>Reject</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {(data?.creds ?? []).length > pendingCreds.length && <div className="mt-2 flex flex-wrap gap-1">{(data?.creds ?? []).filter((c) => c.status !== "pending").slice(0, 10).map((c) => <Pill key={c.id}>{c.title}: {c.status}</Pill>)}</div>}
        </Panel>
      </div>
    </div>
  );
}
