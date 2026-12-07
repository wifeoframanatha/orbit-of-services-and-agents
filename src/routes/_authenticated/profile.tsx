import { pageMeta } from "@/lib/page-meta";
import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader, Panel, Pill } from "@/components/app/common";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => pageMeta("My profile", "My profile in the Company Manager account for professional service delivery."),
  component: ProfilePage,
});

function ProfilePage() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  useEffect(() => { if (me) { setName(me.fullName); setPhone(me.phone ?? ""); } }, [me]);
  if (!me) return null;
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from("profiles").update({ full_name: name, phone, updated_at: new Date().toISOString() }).eq("id", me.id);
    if (error) toast.error(error.message);
    else { toast.success("Profile saved"); qc.invalidateQueries({ queryKey: ["me"] }); }
  };
  return (
    <div>
      <PageHeader title="My profile" description="Your personal details and access." />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Panel title="Personal details">
          <form onSubmit={save} className="grid max-w-lg gap-3">
            <div className="space-y-1"><Label htmlFor="pn">Full name</Label><Input id="pn" value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div className="space-y-1"><Label htmlFor="pe">Email</Label><Input id="pe" value={me.email} disabled /></div>
            <div className="space-y-1"><Label htmlFor="pp">Phone</Label><Input id="pp" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
            <div><Button type="submit">Save changes</Button></div>
          </form>
        </Panel>
        <Panel title="Access">
          <div className="flex flex-wrap gap-1">{me.roles.map((r) => <Pill key={r} tone="primary">{r}</Pill>)}</div>
        </Panel>
      </div>
    </div>
  );
}
