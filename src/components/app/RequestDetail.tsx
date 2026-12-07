import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { vendorCompanyNames } from "@/lib/request-company-names";
import { useMe } from "@/hooks/use-auth";
import { runAgent } from "@/lib/ai.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Empty, Field, Loading, PageHeader, Panel, Pill, StatusPill } from "./common";
import { STATUS_ORDER, STATUS_LABEL, fmtDate, fmtDateTime, money, slaState, type AppRole, type RequestStatus } from "@/lib/format";

export const selectCls = "h-8 rounded-md border border-input bg-background px-2 text-[13px]";

function errMsg(e: unknown) { return e instanceof Error ? e.message : String((e as { message?: string })?.message ?? e); }

export async function uploadFile(prefix: string, file: File) {
  const path = `${prefix}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]+/g, "_")}`;
  const { error } = await supabase.storage.from("documents").upload(path, file);
  if (error) throw error;
  return path;
}

export async function openFile(path: string) {
  const { data, error } = await supabase.storage.from("documents").createSignedUrl(path, 300);
  if (error || !data) { toast.error("Could not open this file"); return; }
  window.open(data.signedUrl, "_blank", "noopener");
}

export function RequestDetail({ id, role }: { id: string; role: AppRole }) {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const key = ["request", id];
  const refresh = () => { qc.invalidateQueries({ queryKey: key }); qc.invalidateQueries({ queryKey: ["requests"] }); };

  const { data, isLoading } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data: request, error } = await supabase.from("service_requests")
        .select("*, services(name, required_documents, base_price), companies(legal_name), vendors(full_name, category)")
        .eq("id", id).maybeSingle();
      if (error) throw error;
      if (!request) return null;
      const names = role === "vendor" ? await vendorCompanyNames() : new Map<string, string>();
      const name = request.company_id ? names.get(request.company_id) : undefined;
      const r = { ...request, companies: request.companies ?? (name ? { legal_name: name } : null) };
      const [docs, msgs, hist, quotes, invs] = await Promise.all([
        supabase.from("documents").select("*").eq("request_id", id).order("created_at", { ascending: false }),
        supabase.from("request_messages").select("*").eq("request_id", id).order("created_at"),
        supabase.from("status_history").select("*").eq("request_id", id).order("created_at"),
        supabase.from("quotations").select("*").eq("request_id", id).order("created_at", { ascending: false }),
        supabase.from("invoices").select("*").eq("request_id", id).order("created_at", { ascending: false }),
      ]);
      return { r, docs: docs.data ?? [], msgs: msgs.data ?? [], hist: hist.data ?? [], quotes: quotes.data ?? [], invs: invs.data ?? [] };
    },
  });

  const act = useMutation({
    mutationFn: async (fn: () => PromiseLike<unknown>) => { const res = (await fn()) as { error?: unknown } | undefined; if (res && res.error) throw res.error; },
    onSuccess: () => { toast.success("Saved"); refresh(); },
    onError: (e) => toast.error(errMsg(e)),
  });

  if (isLoading) return <Loading />;
  if (!data) return <div><PageHeader title="Request not found" /><Empty title="This request doesn't exist or you don't have access to it." /></div>;
  const { r, docs, msgs, hist, quotes, invs } = data;
  const sla = slaState(r.sla_due, r.status);
  const back = role === "admin" ? "/admin/requests" : role === "vendor" ? (r.status === "assigned" ? "/vendor/firm" : "/vendor/tasks") : "/client/requests";

  return (
    <div>
      <PageHeader
        title={`${r.task_code && role === "vendor" ? r.task_code : r.ref_code} · ${r.title}`}
        description={`${r.services?.name ?? "Custom service"}${r.companies?.legal_name ? " · " + r.companies.legal_name : ""}`}
        actions={<><StatusPill status={r.status} /><Pill tone={sla.tone}>{sla.label}</Pill><Button asChild size="sm" variant="outline"><Link to={back}>Back</Link></Button></>}
      />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="grid min-w-0 gap-4">
          <Panel title="Requirement">
            <p className="whitespace-pre-wrap text-[13px]">{r.requirements || "No details given."}</p>
            <div className="mt-3 grid gap-1"><div className="text-[12px] text-muted-foreground">Progress {r.progress}%</div><Progress value={r.progress} /></div>
            {r.ai_summary && role !== "client" ? <div className="mt-3 rounded-md border bg-muted/40 p-2 text-[12.5px] whitespace-pre-wrap"><div className="mb-1 font-medium">AI analysis</div>{String((r.ai_summary as { text?: string }).text ?? "")}</div> : null}
          </Panel>
          <DocumentsPanel role={role} r={r} docs={docs} userId={me?.id} onChange={refresh} act={act.mutate} />
          <MessagesPanel role={role} requestId={r.id} msgs={msgs} userId={me?.id} onChange={refresh} />
          {role !== "vendor" && <QuotesPanel role={role} r={r} quotes={quotes} invs={invs} act={act.mutate} />}
        </div>
        <div className="grid content-start gap-4">
          <Panel title="Details">
            <Field label="Reference">{r.ref_code}</Field>
            {r.task_code && <Field label="Task code">{r.task_code}</Field>}
            <Field label="Urgency">{r.urgency}</Field>
            <Field label="Priority">{r.priority}</Field>
            <Field label="Due">{fmtDate(r.sla_due)}</Field>
            {role !== "client" && <Field label="Professional">{r.vendors?.full_name ?? "Unassigned"}</Field>}
            {role !== "client" && <Field label="Professional fee">{r.vendor_fee != null ? money(r.vendor_fee) : "—"}</Field>}
            <Field label="Created">{fmtDateTime(r.created_at)}</Field>
          </Panel>
          {role === "admin" && <AdminActions r={r} act={act.mutate} />}
          {role === "client" && <ClientActions r={r} act={act.mutate} />}
          {role === "vendor" && <VendorActions r={r} act={act.mutate} />}
          {role !== "client" && <AgentPanel role={role} requestId={r.id} onDone={refresh} />}
          <Panel title="History">
            {hist.length === 0 ? <Empty title="No history yet." /> : (
              <ol className="grid gap-2 text-[12.5px]">
                {hist.map((h) => <li key={h.id} className="flex justify-between gap-2"><span>{STATUS_LABEL[h.to_status as RequestStatus]}</span><span className="text-muted-foreground">{fmtDateTime(h.created_at)}</span></li>)}
              </ol>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}

type Req = { id: string; status: RequestStatus; assigned_vendor_id: string | null; vendor_fee: number | null; client_id: string; progress: number; sla_due: string | null; priority: string; admin_notes: string | null; services: { base_price: number } | null };
type Act = (fn: () => PromiseLike<unknown>) => void;

function AdminActions({ r, act }: { r: Req; act: Act }) {
  const [status, setStatus] = useState<RequestStatus>(r.status);
  const [vendor, setVendor] = useState(r.assigned_vendor_id ?? "");
  const [fee, setFee] = useState(String(r.vendor_fee ?? ""));
  const [sla, setSla] = useState(r.sla_due ?? "");
  const [priority, setPriority] = useState(r.priority);
  const { data: vendors = [] } = useQuery({
    queryKey: ["vendors", "verified"],
    queryFn: async () => (await supabase.from("vendors").select("id, full_name, category, verification_status").order("full_name")).data ?? [],
  });
  return (
    <Panel title="Admin actions">
      <div className="grid gap-3 text-[13px]">
        <label className="grid gap-1">Status
          <div className="flex gap-2"><select className={selectCls + " flex-1"} value={status} onChange={(e) => setStatus(e.target.value as RequestStatus)}>{STATUS_ORDER.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select>
          <Button size="sm" onClick={() => act(() => supabase.from("service_requests").update({ status, ...(status === "approved" ? { progress: 100 } : {}) }).eq("id", r.id))}>Update</Button></div>
        </label>
        <label className="grid gap-1">Assign professional
          <select className={selectCls} value={vendor} onChange={(e) => setVendor(e.target.value)}>
            <option value="">— Unassigned —</option>
            {vendors.map((v) => <option key={v.id} value={v.id}>{v.full_name || "Unnamed"} · {v.category}{v.verification_status !== "verified" ? " (unverified)" : ""}</option>)}
          </select>
        </label>
        <label className="grid gap-1">Professional fee (₹)<Input type="number" min={0} value={fee} onChange={(e) => setFee(e.target.value)} /></label>
        <Button size="sm" variant="outline" disabled={!vendor} onClick={() => act(() => supabase.from("service_requests").update({
          assigned_vendor_id: vendor, vendor_fee: fee ? Number(fee) : null,
          ...(["new_request","ai_analysis","missing_documents","under_admin_review","ready_for_assignment"].includes(r.status) ? { status: "assigned" as RequestStatus } : {}),
        }).eq("id", r.id))}>Assign</Button>
        <div className="grid grid-cols-2 gap-2">
          <label className="grid gap-1">Due date<Input type="date" value={sla} onChange={(e) => setSla(e.target.value)} /></label>
          <label className="grid gap-1">Priority<select className={selectCls} value={priority} onChange={(e) => setPriority(e.target.value)}>{["low","medium","high","critical"].map((p) => <option key={p}>{p}</option>)}</select></label>
        </div>
        <Button size="sm" variant="outline" onClick={() => act(() => supabase.from("service_requests").update({ sla_due: sla || null, priority }).eq("id", r.id))}>Save schedule</Button>
      </div>
    </Panel>
  );
}

function ClientActions({ r, act }: { r: Req; act: Act }) {
  const canSubmit = ["new_request", "ai_analysis", "missing_documents"].includes(r.status);
  const canCancel = ["new_request", "ai_analysis", "missing_documents", "under_admin_review", "ready_for_assignment"].includes(r.status);
  if (!canSubmit && !canCancel) return null;
  return (
    <Panel title="Actions">
      <div className="grid gap-2">
        {canSubmit && <Button size="sm" onClick={() => act(() => supabase.rpc("client_submit_for_review", { _request: r.id }))}>Submit for review</Button>}
        {canCancel && <Button size="sm" variant="outline" onClick={() => { if (confirm("Cancel this request?")) act(() => supabase.rpc("client_cancel_request", { _request: r.id })); }}>Cancel request</Button>}
      </div>
    </Panel>
  );
}

function VendorActions({ r, act }: { r: Req; act: Act }) {
  const [progress, setProgress] = useState(r.progress);
  const set = (to: RequestStatus, p = progress) => act(() => supabase.rpc("vendor_update_task", { _request: r.id, _to: to, _progress: p }));
  return (
    <Panel title="Task actions">
      <div className="grid gap-2 text-[13px]">
        {r.status === "assigned" && <>
          <Button size="sm" onClick={() => set("accepted")}>Activate request</Button>
          <Button size="sm" variant="outline" onClick={() => { const reason = prompt("Reason for declining?") ?? ""; act(() => supabase.rpc("vendor_decline_task", { _request: r.id, _reason: reason })); }}>Decline</Button>
        </>}
        {r.status === "accepted" && <Button size="sm" onClick={() => set("in_progress")}>Start work</Button>}
        {(r.status === "in_progress" || r.status === "revision_required") && <>
          <label className="grid gap-1">Progress {progress}%<input type="range" min={0} max={100} value={progress} onChange={(e) => setProgress(Number(e.target.value))} /></label>
          <Button size="sm" variant="outline" onClick={() => set("in_progress")}>Save progress</Button>
          <Button size="sm" onClick={() => set("submitted_for_review")}>Submit for review</Button>
          <p className="text-[12px] text-muted-foreground">Upload at least one deliverable before submitting.</p>
        </>}
        {!["assigned","accepted","in_progress","revision_required"].includes(r.status) && <p className="text-muted-foreground">No action needed right now.</p>}
      </div>
    </Panel>
  );
}

type Doc = { id: string; file_name: string; file_path: string; kind: string; status: string; uploaded_by: string; created_at: string; review_note: string | null };
function DocumentsPanel({ role, r, docs, userId, onChange, act }: { role: AppRole; r: Req & { services: { required_documents?: string[] } | null }; docs: Doc[]; userId: string | undefined; onChange: () => void; act: Act }) {
  const [busy, setBusy] = useState(false);
  const upload = async (files: FileList | null) => {
    if (!files?.length || !userId) return;
    setBusy(true);
    try {
      for (const f of Array.from(files)) {
        const path = await uploadFile(`req/${r.id}`, f);
        const { error } = await supabase.from("documents").insert({ request_id: r.id, uploaded_by: userId, file_path: path, file_name: f.name, mime_type: f.type, size_bytes: f.size, kind: role === "vendor" ? "deliverable" : "supporting" });
        if (error) throw error;
      }
      toast.success("Uploaded"); onChange();
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  const required = (r.services as { required_documents?: string[] } | null)?.required_documents ?? [];
  return (
    <Panel title="Documents" actions={<label className="cursor-pointer"><input type="file" multiple className="hidden" onChange={(e) => upload(e.target.files)} disabled={busy} /><span className="inline-flex h-7 items-center rounded-md border px-2 text-[12px] hover:bg-accent">{busy ? "Uploading…" : role === "vendor" ? "Upload deliverable" : "Upload"}</span></label>}>
      {required.length > 0 && role !== "vendor" && <div className="mb-2 flex flex-wrap gap-1 text-[12px]"><span className="text-muted-foreground">Required:</span>{required.map((d) => <Pill key={d}>{d}</Pill>)}</div>}
      {docs.length === 0 ? <Empty title="No documents yet." /> : (
        <ul className="divide-y text-[13px]">
          {docs.map((d) => (
            <li key={d.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2">
              <button className="min-w-0 truncate text-left text-primary hover:underline" onClick={() => openFile(d.file_path)}>{d.file_name}</button>
              <div className="flex items-center gap-1">
                <Pill>{d.kind}</Pill><StatusPill status={d.status} />
                {role === "admin" && d.status === "uploaded" && <>
                  <Button size="sm" variant="ghost" className="h-6" onClick={() => act(() => supabase.from("documents").update({ status: "approved" }).eq("id", d.id))}>Approve</Button>
                  <Button size="sm" variant="ghost" className="h-6" onClick={() => act(() => supabase.from("documents").update({ status: "rejected" }).eq("id", d.id))}>Reject</Button>
                </>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

type Msg = { id: string; author_id: string; author_role: string; body: string; visibility: string; created_at: string };
function MessagesPanel({ role, requestId, msgs, userId, onChange }: { role: AppRole; requestId: string; msgs: Msg[]; userId: string | undefined; onChange: () => void }) {
  const [body, setBody] = useState("");
  const [internal, setInternal] = useState(false);
  const send = async () => {
    if (!body.trim() || !userId) return;
    const { error } = await supabase.from("request_messages").insert({ request_id: requestId, author_id: userId, author_role: role, body: body.trim(), visibility: internal ? "internal" : "all" });
    if (error) toast.error(error.message); else { setBody(""); onChange(); }
  };
  return (
    <Panel title="Messages">
      <div className="grid gap-2">
        {msgs.length === 0 && <Empty title="No messages yet." />}
        {msgs.map((m) => (
          <div key={m.id} className={"rounded-md border p-2 text-[13px] " + (m.author_id === userId ? "bg-accent/40" : "")}>
            <div className="mb-0.5 flex justify-between text-[11.5px] text-muted-foreground"><span className="capitalize">{m.author_role}{m.visibility === "internal" ? " · internal" : ""}</span><span>{fmtDateTime(m.created_at)}</span></div>
            <div className="whitespace-pre-wrap">{m.body}</div>
          </div>
        ))}
        <Textarea placeholder="Write a message…" value={body} onChange={(e) => setBody(e.target.value)} rows={3} />
        <div className="flex items-center justify-between gap-2">
          {role !== "client" ? <label className="flex items-center gap-1 text-[12px]"><input type="checkbox" checked={internal} onChange={(e) => setInternal(e.target.checked)} /> Internal (hidden from client)</label> : <span />}
          <Button size="sm" onClick={send} disabled={!body.trim()}>Send</Button>
        </div>
      </div>
    </Panel>
  );
}

type Quote = { id: string; amount: number; tax_amount: number; description: string | null; status: string; created_at: string };
type Inv = { id: string; invoice_no: string; amount: number; tax_amount: number; status: string; due_date: string | null };
function QuotesPanel({ role, r, quotes, invs, act }: { role: AppRole; r: Req; quotes: Quote[]; invs: Inv[]; act: Act }) {
  const [amount, setAmount] = useState(String(r.services?.base_price ?? ""));
  const [desc, setDesc] = useState("");
  return (
    <Panel title="Quotation & billing">
      <div className="grid gap-3 text-[13px]">
        {quotes.length === 0 && invs.length === 0 && <Empty title="No quotation or invoice yet." />}
        {quotes.map((q) => (
          <div key={q.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-md border p-2">
            <div className="min-w-0"><div className="font-medium">Quotation {money(Number(q.amount) + Number(q.tax_amount))}</div><div className="truncate text-muted-foreground">{q.description ?? ""}</div></div>
            <div className="flex items-center gap-1"><StatusPill status={q.status} />
              {role === "client" && q.status === "sent" && <>
                <Button size="sm" className="h-7" onClick={() => act(() => supabase.rpc("client_respond_quotation", { _quote: q.id, _accept: true }))}>Accept</Button>
                <Button size="sm" variant="outline" className="h-7" onClick={() => act(() => supabase.rpc("client_respond_quotation", { _quote: q.id, _accept: false }))}>Reject</Button>
              </>}
            </div>
          </div>
        ))}
        {invs.map((i) => (
          <div key={i.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-md border p-2">
            <div><div className="font-medium">{i.invoice_no} · {money(Number(i.amount) + Number(i.tax_amount))}</div><div className="text-muted-foreground">Due {fmtDate(i.due_date)}</div></div>
            <div className="flex items-center gap-1"><StatusPill status={i.status} />{role === "client" && i.status === "unpaid" && <Button asChild size="sm" className="h-7"><Link to="/client/invoices">Pay</Link></Button>}</div>
          </div>
        ))}
        {role === "admin" && (
          <div className="grid gap-2 border-t pt-3">
            <div className="grid grid-cols-[8rem_minmax(0,1fr)] gap-2"><Input type="number" min={0} placeholder="Amount ₹" value={amount} onChange={(e) => setAmount(e.target.value)} /><Input placeholder="Description" value={desc} onChange={(e) => setDesc(e.target.value)} /></div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" disabled={!amount} onClick={() => act(() => supabase.from("quotations").insert({ request_id: r.id, amount: Number(amount), tax_amount: Math.round(Number(amount) * 0.18), description: desc || null }))}>Send quotation (+18% GST)</Button>
              <Button size="sm" variant="outline" disabled={!amount} onClick={() => act(async () => {
                const due = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
                const res = await supabase.from("invoices").insert({ request_id: r.id, client_id: r.client_id, amount: Number(amount), tax_amount: Math.round(Number(amount) * 0.18), due_date: due });
                if (res.error) return res;
                if (["approved", "delivered"].includes(r.status)) return supabase.from("service_requests").update({ status: "payment_pending" }).eq("id", r.id);
                return res;
              })}>Raise invoice (+18% GST)</Button>
            </div>
          </div>
        )}
      </div>
    </Panel>
  );
}

export function AgentPanel({ role, requestId, onDone }: { role: AppRole; requestId: string | null; onDone?: () => void }) {
  const run = useServerFn(runAgent);
  const [code, setCode] = useState("");
  const [out, setOut] = useState("");
  const { data: agents = [] } = useQuery({
    queryKey: ["agents"],
    queryFn: async () => (await supabase.from("ai_agents").select("code, name, enabled, allowed_roles").order("sort")).data ?? [],
  });
  const mine = agents.filter((a) => a.enabled && a.allowed_roles.includes(role));
  const m = useMutation({
    mutationFn: () => run({ data: { agentCode: code, requestId } }),
    onSuccess: (res) => { if (res.ok) { setOut(res.output); onDone?.(); } else toast.error(res.error ?? "Agent failed"); },
    onError: (e) => toast.error(errMsg(e)),
  });
  return (
    <Panel title="AI assistant">
      <div className="grid gap-2 text-[13px]">
        <select className={selectCls} value={code} onChange={(e) => setCode(e.target.value)}>
          <option value="">Choose an agent…</option>
          {mine.map((a) => <option key={a.code} value={a.code}>{a.code} · {a.name}</option>)}
        </select>
        <Button size="sm" disabled={!code || m.isPending} onClick={() => m.mutate()}>{m.isPending ? "Running…" : "Run agent"}</Button>
        {out && <div className="max-h-80 overflow-auto whitespace-pre-wrap rounded-md border bg-muted/40 p-2 text-[12.5px]">{out}</div>}
      </div>
    </Panel>
  );
}
