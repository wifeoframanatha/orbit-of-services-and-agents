import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BriefcaseBusiness, Coins, Inbox } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, Panel, Stat } from "@/components/app/common";
import { ClaimAdmin } from "@/components/app/ClaimAdmin";
import { RequestsTable, useRequests } from "@/components/app/RequestsTable";
import { Button } from "@/components/ui/button";
import { money } from "@/lib/format";
import { isActiveAssignment } from "@/lib/vendor-requests";
import { pageMeta } from "@/lib/page-meta";

export const Route = createFileRoute("/_authenticated/vendor/")({
  head: () => pageMeta("Professional dashboard", "Your incoming firm requests, active assignments and professional earnings."),
  component: Page,
});

function Page() {
  const { data: rows = [] } = useRequests();
  const { data: v } = useQuery({
    queryKey: ["vendor-me"],
    queryFn: async () => {
      const [me, p] = await Promise.all([supabase.from("vendors").select("*").maybeSingle(), supabase.from("vendor_payouts").select("net_amount, status")]);
      return { me: me.data, earned: (p.data ?? []).reduce((s, x) => s + Number(x.net_amount), 0) };
    },
  });
  const active = rows.filter((r) => isActiveAssignment(r.status));
  return (
    <div>
      <PageHeader title="Dashboard" description="Your assignments and earnings." />
      <div className="grid gap-4 p-4 sm:p-6">
        <ClaimAdmin />
        {v?.me && v.me.verification_status !== "verified" && (
          <div className="grid gap-2 rounded-md border border-warning/30 bg-warning-soft p-3 text-[13px] sm:flex sm:items-center sm:justify-between">
            <span>Your profile is {v.me.verification_status}. Complete your profile and upload credentials to get verified.</span>
            <Button asChild size="sm" variant="outline"><Link to="/vendor/profile">Complete profile</Link></Button>
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-3">
          <Link to="/vendor/firm"><Stat label="Incoming firm requests" value={rows.filter((r) => r.status === "assigned").length} icon={<Inbox className="size-4" />} /></Link>
          <Stat label="Active tasks" value={active.length} tone="info" icon={<BriefcaseBusiness className="size-4" />} />
          <Stat label="Total earnings" value={money(v?.earned ?? 0)} tone="success" icon={<Coins className="size-4" />} />
        </div>
        <Panel title="Active work" bodyClassName="p-0"><RequestsTable role="vendor" rows={active} showViews={false} /></Panel>
      </div>
    </div>
  );
}
