import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

// Shown only while the platform has no administrator yet.
export function ClaimAdmin() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: exists } = useQuery({ queryKey: ["admin-exists"], queryFn: async () => (await supabase.rpc("admin_exists")).data ?? true });
  if (exists !== false) return null;
  return (
    <div className="mb-4 grid gap-2 rounded-md border border-primary/30 bg-accent/40 p-3 text-[13px] sm:flex sm:items-center sm:justify-between">
      <div><div className="font-medium">No administrator yet</div><div className="text-muted-foreground">As the first user, you can take the admin role to manage the platform.</div></div>
      <Button size="sm" onClick={async () => {
        const { data, error } = await supabase.rpc("claim_first_admin");
        if (error || !data) { toast.error("Someone already claimed admin"); return; }
        toast.success("You are now the administrator");
        await qc.invalidateQueries(); navigate({ to: "/admin" });
      }}>Become admin</Button>
    </div>
  );
}
