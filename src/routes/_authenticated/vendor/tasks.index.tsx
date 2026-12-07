import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, Loading } from "@/components/app/common";
import { RequestsTable, useRequests } from "@/components/app/RequestsTable";

export const Route = createFileRoute("/_authenticated/vendor/tasks/")({
  head: () => ({ meta: [{ title: "Assignments — Company Manager" }] }),
  component: Page,
});

function Page() {
  const { data, isLoading } = useRequests();
  return (
    <div>
      <PageHeader title="Assignments" description="Tasks assigned to you by the operations team." />
      <div className="p-4 sm:p-6">{isLoading ? <Loading /> : <RequestsTable role="vendor" rows={data ?? []} />}</div>
    </div>
  );
}
