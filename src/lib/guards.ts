import { redirect } from "@tanstack/react-router";
import type { QueryClient } from "@tanstack/react-query";
import { meQuery } from "@/hooks/use-auth";
import type { AppRole } from "@/lib/format";

export async function requireRole(queryClient: QueryClient, role: AppRole) {
  const me = await queryClient.ensureQueryData(meQuery);
  if (!me) throw redirect({ to: "/auth" });
  if (!me.roles.includes(role)) throw redirect({ to: "/dashboard" });
  return { me };
}
