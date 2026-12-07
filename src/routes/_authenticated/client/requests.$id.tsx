import { createFileRoute } from "@tanstack/react-router";
import { RequestDetail } from "@/components/app/RequestDetail";

export const Route = createFileRoute("/_authenticated/client/requests/$id")({
  head: () => ({ meta: [{ title: "Request — Company Manager" }] }),
  component: Page,
});

function Page() {
  const { id } = Route.useParams();
  return <RequestDetail id={id} role="client" />;
}
