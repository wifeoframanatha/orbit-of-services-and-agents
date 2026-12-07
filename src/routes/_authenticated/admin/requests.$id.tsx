import { pageMeta } from "@/lib/page-meta";
import { createFileRoute } from "@tanstack/react-router";
import { RequestDetail } from "@/components/app/RequestDetail";

export const Route = createFileRoute("/_authenticated/admin/requests/$id")({
  head: () => pageMeta("Operations request details", "Operations request details in the Company Manager operations console for professional service delivery."),
  component: Page,
});

function Page() {
  const { id } = Route.useParams();
  return <RequestDetail id={id} role="admin" />;
}
