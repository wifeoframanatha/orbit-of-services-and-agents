import { pageMeta } from "@/lib/page-meta";
import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/hooks/use-auth";
import { PageHeader, Panel, Pill } from "@/components/app/common";
import { selectCls, uploadFile } from "@/components/app/RequestDetail";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { money } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/client/new")({
  head: () => pageMeta("New request", "New request in the Company Manager client portal for professional service delivery."),
  component: Page,
});

function Page() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data } = useQuery({
    queryKey: ["new-request-data"],
    queryFn: async () => {
      const [s, c] = await Promise.all([
        supabase.from("services").select("*, service_categories(name, sort)").eq("active", true).order("name"),
        supabase.from("companies").select("id, legal_name").maybeSingle(),
      ]);
      return { services: s.data ?? [], company: c.data };
    },
  });
  const [serviceId, setServiceId] = useState("");
  const [title, setTitle] = useState("");
  const [req, setReq] = useState("");
  const [urgency, setUrgency] = useState("normal");
  const [files, setFiles] = useState<FileList | null>(null);
  const [busy, setBusy] = useState(false);
  const svc = data?.services.find((s) => s.id === serviceId);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!me) return;
    setBusy(true);
    try {
      const sla = svc ? new Date(Date.now() + svc.sla_days * 86400000).toISOString().slice(0, 10) : null;
      const { data: row, error } = await supabase.from("service_requests").insert({
        client_id: me.id, company_id: data?.company?.id ?? null, service_id: serviceId || null, title: title || svc?.name || "Service request",
        requirements: req, urgency, priority: urgency === "urgent" ? "high" : "medium", sla_due: sla,
      }).select("id").single();
      if (error) throw error;
      for (const f of Array.from(files ?? [])) {
        const path = await uploadFile(`req/${row.id}`, f);
        await supabase.from("documents").insert({ request_id: row.id, uploaded_by: me.id, file_path: path, file_name: f.name, mime_type: f.type, size_bytes: f.size });
      }
      toast.success("Request submitted");
      qc.invalidateQueries({ queryKey: ["requests"] });
      navigate({ to: "/client/requests/$id", params: { id: row.id } });
    } catch (err) { toast.error(err instanceof Error ? err.message : (err as { message?: string }).message ?? "Could not submit"); }
    finally { setBusy(false); }
  };

  return (
    <div>
      <PageHeader title="New service request" description="Tell us what you need. Upload documents now or later." />
      <div className="grid max-w-3xl gap-4 p-4 sm:p-6">
        <Panel>
          <form onSubmit={submit} className="grid gap-3 text-[13px]">
            <label className="grid gap-1">Service
              <select required className={selectCls} value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
                <option value="">Choose a service…</option>
                {(data?.services ?? []).map((s) => <option key={s.id} value={s.id}>{s.service_categories?.name} — {s.name} ({money(s.base_price)})</option>)}
              </select>
            </label>
            {svc && <div className="rounded-md border bg-muted/40 p-2"><div>{svc.description}</div><div className="mt-1 text-muted-foreground">Typical timeline {svc.sla_days} days · from {money(svc.base_price)}</div>
              {svc.required_documents.length > 0 && <div className="mt-1 flex flex-wrap gap-1"><span className="text-muted-foreground">Please upload:</span>{svc.required_documents.map((d) => <Pill key={d}>{d}</Pill>)}</div>}</div>}
            <label className="grid gap-1">Title<Input placeholder={svc?.name ?? "Short title"} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
            <label className="grid gap-1">Requirements<Textarea required rows={5} placeholder="Describe what you need, deadlines and anything we should know." value={req} onChange={(e) => setReq(e.target.value)} /></label>
            <label className="grid gap-1">Urgency<select className={selectCls} value={urgency} onChange={(e) => setUrgency(e.target.value)}><option value="normal">Normal</option><option value="urgent">Urgent</option></select></label>
            <label className="grid gap-1">Documents<input type="file" multiple onChange={(e) => setFiles(e.target.files)} /></label>
            {!data?.company && <p className="text-muted-foreground">Tip: add your company profile so it's linked to this request.</p>}
            <div><Button type="submit" disabled={busy}>{busy ? "Submitting…" : "Submit request"}</Button></div>
          </form>
        </Panel>
      </div>
    </div>
  );
}
