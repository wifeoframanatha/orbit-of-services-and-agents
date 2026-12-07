import { createFileRoute, redirect } from "@tanstack/react-router";
import { homeFor, meQuery } from "@/hooks/use-auth";

export const Route = createFileRoute("/_authenticated/dashboard")({
  beforeLoad: async ({ context }) => {
    const me = await context.queryClient.fetchQuery(meQuery);
    if (!me) throw redirect({ to: "/auth" });
    throw redirect({ to: homeFor(me.roles) });
  },
});
