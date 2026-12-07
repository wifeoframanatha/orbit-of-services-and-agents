import { createFileRoute, Outlet } from "@tanstack/react-router";
import { requireRole } from "@/lib/guards";

export const Route = createFileRoute("/_authenticated/client")({
  beforeLoad: ({ context }) => requireRole(context.queryClient, "client"),
  component: Outlet,
});
