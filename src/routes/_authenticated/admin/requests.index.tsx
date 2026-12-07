import { pageMeta } from "@/lib/page-meta";
import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, Loading } from "@/components/app/common";
import { RequestsTable, useRequests } from "@/components/app/RequestsTable";

export const Route = createFileRoute("/_authenticated/admin/requests/")({
  head: () => pageMeta("Service requests", "Service requests in the Company Manager operations console for professional service delivery."),
  component: Page,
});

function Page() {
  const { data, isLoading } = useRequests();
  return (
    <div>
      <PageHeader title="Service requests" description="Every client request, from intake to completion." />
      <div className="p-4 sm:p-6">{isLoading ? <Loading /> : <RequestsTable role="admin" rows={data ?? []} />}</div>
    </div>
  );
}
