import { pageMeta } from "@/lib/page-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader, Loading } from "@/components/app/common";
import { RequestsTable, useRequests } from "@/components/app/RequestsTable";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/client/requests/")({
  head: () => pageMeta("My requests", "My requests in the Company Manager client portal for professional service delivery."),
  component: Page,
});

function Page() {
  const { data, isLoading } = useRequests();
  return (
    <div>
      <PageHeader title="My requests" actions={<Button asChild size="sm"><Link to="/client/new">New request</Link></Button>} />
      <div className="p-4 sm:p-6">{isLoading ? <Loading /> : <RequestsTable role="client" rows={data ?? []} />}</div>
    </div>
  );
}
