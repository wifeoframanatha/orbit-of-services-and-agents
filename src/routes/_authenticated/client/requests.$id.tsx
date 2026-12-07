import { pageMeta } from "@/lib/page-meta";
import { createFileRoute } from "@tanstack/react-router";
import { RequestDetail } from "@/components/app/RequestDetail";

export const Route = createFileRoute("/_authenticated/client/requests/$id")({
  head: () => pageMeta("Client request details", "Client request details in the Company Manager client portal for professional service delivery."),
  component: Page,
});

function Page() {
  const { id } = Route.useParams();
  return <RequestDetail id={id} role="client" />;
}
