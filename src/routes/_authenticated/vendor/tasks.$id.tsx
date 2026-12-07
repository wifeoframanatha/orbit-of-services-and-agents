import { createFileRoute } from "@tanstack/react-router";
import { RequestDetail } from "@/components/app/RequestDetail";
import { pageMeta } from "@/lib/page-meta";

export const Route = createFileRoute("/_authenticated/vendor/tasks/$id")({
  head: () => pageMeta("Professional request details", "Review client requirements, activate requests, share deliverables and track assignment progress."),
  component: Page,
});

function Page() {
  const { id } = Route.useParams();
  return <RequestDetail id={id} role="vendor" />;
}
