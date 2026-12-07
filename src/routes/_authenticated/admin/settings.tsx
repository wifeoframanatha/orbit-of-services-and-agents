import { pageMeta } from "@/lib/page-meta";
import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Field, PageHeader, Panel } from "@/components/app/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

export const Route = createFileRoute("/_authenticated/admin/settings")({
  head: () => pageMeta("Settings", "Settings in the Company Manager operations console for professional service delivery."),
  component: Page,
});

function Page() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["settings"], queryFn: async () => (await supabase.from("system_settings").select("*")).data ?? [] });
  const get = (k: string) => data?.find((s) => s.key === k)?.value;
  const [pct, setPct] = useState("20");
  const [auto, setAuto] = useState(false);
  useEffect(() => { if (data) { setPct(String(get("commission_pct") ?? 20)); setAuto(Boolean(get("auto_allocation"))); } }, [data]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = async () => {
    const n = Number(pct);
    if (!(n >= 0 && n <= 100)) { toast.error("Commission must be between 0 and 100"); return; }
    const r = await Promise.all([
      supabase.from("system_settings").update({ value: n, updated_at: new Date().toISOString() }).eq("key", "commission_pct"),
      supabase.from("system_settings").update({ value: auto, updated_at: new Date().toISOString() }).eq("key", "auto_allocation"),
    ]);
    const err = r.find((x) => x.error)?.error;
    if (err) toast.error(err.message); else { toast.success("Settings saved"); qc.invalidateQueries({ queryKey: ["settings"] }); }
  };
  return (
    <div>
      <PageHeader title="Settings" description="Platform-wide business settings." />
      <div className="grid max-w-2xl gap-4 p-4 sm:p-6">
        <Panel title="Commercials">
          <div className="grid gap-3 text-[13px]">
            <label className="grid gap-1">Platform commission on professional fees (%)<Input type="number" min={0} max={100} value={pct} onChange={(e) => setPct(e.target.value)} className="max-w-32" /></label>
            <label className="flex items-center gap-2"><Switch checked={auto} onCheckedChange={setAuto} /> Suggest automatic professional allocation</label>
            <div><Button onClick={save}>Save settings</Button></div>
          </div>
        </Panel>
        <Panel title="Payments">
          <Field label="Payment gateway">{String(get("payment_gateway") ?? "not_connected").replace(/_/g, " ")}</Field>
          <p className="mt-2 text-[12.5px] text-muted-foreground">Client payments are recorded in test mode until a payment provider is connected.</p>
        </Panel>
      </div>
    </div>
  );
}
