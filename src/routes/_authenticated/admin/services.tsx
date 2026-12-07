import { pageMeta } from "@/lib/page-meta";
import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, Panel, Pill } from "@/components/app/common";
import { DataTable } from "@/components/app/DataTable";
import { selectCls } from "@/components/app/RequestDetail";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { money } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/services")({
  head: () => pageMeta("Service catalogue", "Service catalogue in the Company Manager operations console for professional service delivery."),
  component: Page,
});

function Page() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["catalogue"],
    queryFn: async () => {
      const [c, s] = await Promise.all([
        supabase.from("service_categories").select("*").order("sort"),
        supabase.from("services").select("*, service_categories(name)").order("name"),
      ]);
      return { cats: c.data ?? [], services: s.data ?? [] };
    },
  });
  const mut = useMutation({
    mutationFn: async (fn: () => PromiseLike<{ error: { message: string } | null }>) => { const { error } = await fn(); if (error) throw new Error(error.message); },
    onSuccess: () => { toast.success("Saved"); qc.invalidateQueries({ queryKey: ["catalogue"] }); },
    onError: (e) => toast.error(e.message),
  });
  const [f, setF] = useState({ category_id: "", name: "", base_price: "", sla_days: "7", docs: "" });
  const services = data?.services ?? [];
  type S = (typeof services)[number];
  return (
    <div>
      <PageHeader title="Service catalogue" description="Services clients can request, with prices, timelines and required documents." />
      <div className="grid gap-4 p-4 sm:p-6">
        <Panel title="Add a service">
          <form className="grid gap-2 sm:grid-cols-[12rem_minmax(0,1fr)_8rem_6rem] text-[13px]" onSubmit={(e) => { e.preventDefault(); mut.mutate(() => supabase.from("services").insert({ category_id: f.category_id, name: f.name, base_price: Number(f.base_price || 0), sla_days: Number(f.sla_days || 7), required_documents: f.docs.split(",").map((d) => d.trim()).filter(Boolean) })); setF({ ...f, name: "", base_price: "", docs: "" }); }}>
            <select required className={selectCls} value={f.category_id} onChange={(e) => setF({ ...f, category_id: e.target.value })}><option value="">Category…</option>{(data?.cats ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            <Input required placeholder="Service name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
            <Input type="number" min={0} placeholder="Price ₹" value={f.base_price} onChange={(e) => setF({ ...f, base_price: e.target.value })} />
            <Input type="number" min={1} placeholder="Days" value={f.sla_days} onChange={(e) => setF({ ...f, sla_days: e.target.value })} />
            <Input className="sm:col-span-3" placeholder="Required documents, comma separated" value={f.docs} onChange={(e) => setF({ ...f, docs: e.target.value })} />
            <Button type="submit">Add</Button>
          </form>
        </Panel>
        <DataTable<S>
          rows={services} getId={(r) => r.id} exportName="services"
          columns={[
            { key: "name", header: "Service", cell: (r) => <span className="font-medium">{r.name}</span>, text: (r) => r.name, sort: (r) => r.name },
            { key: "cat", header: "Category", cell: (r) => r.service_categories?.name ?? "—", text: (r) => r.service_categories?.name ?? "" },
            { key: "price", header: "Price", cell: (r) => money(r.base_price), sort: (r) => Number(r.base_price) },
            { key: "sla", header: "Timeline", cell: (r) => `${r.sla_days} days`, sort: (r) => r.sla_days },
            { key: "docs", header: "Required documents", cell: (r) => <span className="text-muted-foreground">{r.required_documents.join(", ")}</span> },
            { key: "active", header: "State", cell: (r) => <Pill tone={r.active ? "success" : "neutral"}>{r.active ? "Active" : "Hidden"}</Pill> },
          ]}
          rowActions={(r) => [
            { label: r.active ? "Hide from clients" : "Make active", onSelect: () => mut.mutate(() => supabase.from("services").update({ active: !r.active }).eq("id", r.id)) },
            { label: "Change price", onSelect: () => { const p = prompt("New price (₹)", String(r.base_price)); if (p) mut.mutate(() => supabase.from("services").update({ base_price: Number(p) }).eq("id", r.id)); } },
            { label: "Delete", destructive: true, onSelect: () => { if (confirm("Delete this service?")) mut.mutate(() => supabase.from("services").delete().eq("id", r.id)); } },
          ]}
        />
      </div>
    </div>
  );
}
