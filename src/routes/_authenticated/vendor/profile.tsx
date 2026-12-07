import { pageMeta } from "@/lib/page-meta";
import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, Panel, StatusPill } from "@/components/app/common";
import { openFile, selectCls, uploadFile } from "@/components/app/RequestDetail";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { fmtDate } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/vendor/profile")({
  head: () => pageMeta("Profile & credentials", "Profile & credentials in the Company Manager delivery workspace for professional service delivery."),
  component: Page,
});

function Page() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["vendor-profile"],
    queryFn: async () => {
      const v = (await supabase.from("vendors").select("*").maybeSingle()).data;
      const c = v ? (await supabase.from("vendor_credentials").select("*").eq("vendor_id", v.id).order("created_at", { ascending: false })).data ?? [] : [];
      return { v, creds: c };
    },
  });
  const v = data?.v;
  const [f, setF] = useState({ full_name: "", category: "CA", qualifications: "", experience_years: "0", expertise: "", registration_no: "", phone: "", bio: "", availability: "available", max_capacity: "5" });
  useEffect(() => { if (v) setF({ full_name: v.full_name, category: v.category, qualifications: v.qualifications ?? "", experience_years: String(v.experience_years), expertise: v.expertise.join(", "), registration_no: v.registration_no ?? "", phone: v.phone ?? "", bio: v.bio ?? "", availability: v.availability, max_capacity: String(v.max_capacity) }); }, [v]);
  const [ct, setCt] = useState(""); const [exp, setExp] = useState(""); const [file, setFile] = useState<File | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ["vendor-profile"] });
  if (!v) return null;
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from("vendors").update({ full_name: f.full_name, category: f.category, qualifications: f.qualifications || null, experience_years: Number(f.experience_years) || 0, expertise: f.expertise.split(",").map((x) => x.trim()).filter(Boolean), registration_no: f.registration_no || null, phone: f.phone || null, bio: f.bio || null, availability: f.availability, max_capacity: Number(f.max_capacity) || 1 }).eq("id", v.id);
    if (error) toast.error(error.message); else { toast.success("Profile saved"); refresh(); }
  };
  const addCred = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const path = file ? await uploadFile(`vendor/${v.id}`, file) : null;
      const { error } = await supabase.from("vendor_credentials").insert({ vendor_id: v.id, title: ct, file_path: path, file_name: file?.name ?? null, expires_on: exp || null });
      if (error) throw error;
      toast.success("Credential submitted"); setCt(""); setExp(""); setFile(null); refresh();
    } catch (err) { toast.error((err as { message?: string }).message ?? "Upload failed"); }
  };
  const inp = (k: keyof typeof f, l: string, type = "text") => <label className="grid gap-1">{l}<Input type={type} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>;
  return (
    <div>
      <PageHeader title="Profile & credentials" actions={<StatusPill status={v.verification_status} />} />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <Panel title="Professional profile">
          <form onSubmit={save} className="grid gap-3 text-[13px] sm:grid-cols-2">
            {inp("full_name", "Full name")}
            <label className="grid gap-1">Category<select className={selectCls} value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{["CA", "CS", "Tax Practitioner", "Advocate", "Accountant"].map((c) => <option key={c}>{c}</option>)}</select></label>
            {inp("qualifications", "Qualifications")}{inp("registration_no", "Membership / registration no.")}
            {inp("experience_years", "Experience (years)", "number")}{inp("phone", "Phone")}
            <label className="grid gap-1">Availability<select className={selectCls} value={f.availability} onChange={(e) => setF({ ...f, availability: e.target.value })}><option value="available">Available</option><option value="busy">Busy</option><option value="unavailable">Unavailable</option></select></label>
            {inp("max_capacity", "Max parallel tasks", "number")}
            <label className="grid gap-1 sm:col-span-2">Expertise (comma separated)<Input value={f.expertise} onChange={(e) => setF({ ...f, expertise: e.target.value })} /></label>
            <label className="grid gap-1 sm:col-span-2">Bio<Textarea rows={3} value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} /></label>
            <div><Button type="submit">Save profile</Button></div>
          </form>
        </Panel>
        <Panel title="Credentials">
          <form onSubmit={addCred} className="grid gap-2 text-[13px]">
            <Input required placeholder="e.g. ICAI membership certificate" value={ct} onChange={(e) => setCt(e.target.value)} />
            <label className="grid gap-1">Expires on<Input type="date" value={exp} onChange={(e) => setExp(e.target.value)} /></label>
            <input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            <Button type="submit" size="sm">Submit for verification</Button>
          </form>
          <ul className="mt-3 divide-y text-[13px]">
            {(data?.creds ?? []).map((c) => (
              <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2">
                <div className="min-w-0"><button className="truncate text-left font-medium hover:underline" onClick={() => c.file_path && openFile(c.file_path)}>{c.title}</button><div className="text-muted-foreground">Expires {fmtDate(c.expires_on)}</div></div>
                <div className="flex items-center gap-1"><StatusPill status={c.status} />{c.status === "pending" && <Button size="sm" variant="ghost" className="h-6" onClick={async () => { await supabase.from("vendor_credentials").delete().eq("id", c.id); refresh(); }}>Remove</Button>}</div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
