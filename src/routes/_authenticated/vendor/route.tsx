import { createFileRoute, Outlet } from "@tanstack/react-router";
import { requireRole } from "@/lib/guards";

export const Route = createFileRoute("/_authenticated/vendor")({
  beforeLoad: ({ context }) => requireRole(context.queryClient, "vendor"),
  component: Outlet,
});
