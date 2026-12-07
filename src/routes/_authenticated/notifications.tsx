import { pageMeta } from "@/lib/page-meta";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PageHeader, Pill } from "@/components/app/common";
import { DataTable } from "@/components/app/DataTable";
import { fmtDateTime } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/notifications")({
  head: () => pageMeta("Notifications", "Notifications in the Company Manager account for professional service delivery."),
  component: NotificationsPage,
});

function NotificationsPage() {
  const qc = useQueryClient();
  const { data = [] } = useQuery({
    queryKey: ["notifications", "all"],
    queryFn: async () => (await supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(500)).data ?? [],
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["notifications"] });
  const mark = useMutation({
    mutationFn: async ({ ids, read }: { ids: string[]; read: boolean }) => { await supabase.from("notifications").update({ read }).in("id", ids); },
    onSuccess: refresh,
  });
  const del = useMutation({
    mutationFn: async (ids: string[]) => { await supabase.from("notifications").delete().in("id", ids); },
    onSuccess: refresh,
  });
  type N = (typeof data)[number];
  return (
    <div>
      <PageHeader title="Notifications" description="Updates on requests, tasks, approvals and payments." />
      <div className="p-4 sm:p-6">
        <DataTable<N>
          rows={data}
          getId={(r) => r.id}
          exportName="notifications"
          views={[
            { key: "all", label: "All", filter: () => true },
            { key: "unread", label: "Unread", filter: (r) => !r.read },
            { key: "read", label: "Read", filter: (r) => r.read },
          ]}
          columns={[
            { key: "state", header: "State", cell: (r) => <Pill tone={r.read ? "neutral" : "primary"}>{r.read ? "Read" : "Unread"}</Pill>, sort: (r) => (r.read ? 1 : 0) },
            { key: "title", header: "Title", cell: (r) => <span className="font-medium">{r.title}</span>, text: (r) => r.title, sort: (r) => r.title },
            { key: "body", header: "Detail", cell: (r) => <span className="text-muted-foreground">{r.body}</span>, text: (r) => r.body ?? "" },
            { key: "at", header: "Received", cell: (r) => fmtDateTime(r.created_at), sort: (r) => r.created_at, text: (r) => r.created_at },
          ]}
          rowActions={(r) => [
            { label: r.read ? "Mark unread" : "Mark read", onSelect: () => mark.mutate({ ids: [r.id], read: !r.read }) },
            { label: "Delete", destructive: true, onSelect: () => del.mutate([r.id]) },
          ]}
          bulkActions={(sel, clear) => (
            <>
              <Button size="sm" variant="outline" className="h-7" onClick={() => { mark.mutate({ ids: sel.map((s) => s.id), read: true }); clear(); }}>Mark read</Button>
              <Button size="sm" variant="outline" className="h-7" onClick={() => { del.mutate(sel.map((s) => s.id)); clear(); }}>Delete</Button>
            </>
          )}
        />
      </div>
    </div>
  );
}
