import { pageMeta } from "@/lib/page-meta";
import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/hooks/use-auth";
import { PageHeader, Panel, StatusPill } from "@/components/app/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/client/company")({
  head: () => pageMeta("Company profile", "Company profile in the Company Manager client portal for professional service delivery."),
  component: Page,
});

const FIELDS = [["legal_name", "Legal name"], ["registration_no", "Registration no."], ["pan", "PAN"], ["gstin", "GSTIN"], ["cin", "CIN"], ["contact_email", "Contact email"], ["contact_phone", "Contact phone"]] as const;
type Form = Record<(typeof FIELDS)[number][0] | "address", string>;

function Page() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const { data: co, isLoading } = useQuery({ queryKey: ["my-company"], queryFn: async () => (await supabase.from("companies").select("*").maybeSingle()).data });
  const [f, setF] = useState<Form>({ legal_name: "", registration_no: "", pan: "", gstin: "", cin: "", contact_email: "", contact_phone: "", address: "" });
  useEffect(() => { if (co) setF({ legal_name: co.legal_name, registration_no: co.registration_no ?? "", pan: co.pan ?? "", gstin: co.gstin ?? "", cin: co.cin ?? "", contact_email: co.contact_email ?? "", contact_phone: co.contact_phone ?? "", address: co.address ?? "" }); }, [co]);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!me) return;
    const vals = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim() || null])) as Record<string, string | null>;
    const payload = { ...vals, legal_name: f.legal_name.trim() };
    const { error } = co ? await supabase.from("companies").update(payload).eq("id", co.id) : await supabase.from("companies").insert({ ...payload, owner_id: me.id });
    if (error) toast.error(error.message); else { toast.success("Company saved"); qc.invalidateQueries({ queryKey: ["my-company"] }); qc.invalidateQueries({ queryKey: ["client-extra"] }); }
  };
  if (isLoading) return null;
  return (
    <div>
      <PageHeader title="Company profile" description="Your business details used on filings and invoices." actions={co ? <StatusPill status={co.verification_status} /> : undefined} />
      <div className="max-w-3xl p-4 sm:p-6">
        <Panel>
          <form onSubmit={save} className="grid gap-3 text-[13px] sm:grid-cols-2">
            {FIELDS.map(([k, l]) => <label key={k} className="grid gap-1">{l}<Input required={k === "legal_name"} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>)}
            <label className="grid gap-1 sm:col-span-2">Registered address<Textarea rows={3} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></label>
            <div><Button type="submit">{co ? "Save changes" : "Add company"}</Button></div>
          </form>
        </Panel>
      </div>
    </div>
  );
}
