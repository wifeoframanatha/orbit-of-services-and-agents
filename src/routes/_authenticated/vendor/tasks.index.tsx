import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app/common";
import { VendorRequests } from "@/components/app/VendorRequests";
import { pageMeta } from "@/lib/page-meta";

export const Route = createFileRoute("/_authenticated/vendor/tasks/")({
  head: () => pageMeta("Assignments", "Accepted client requirements, company details, selected services and delivery progress."),
  component: Page,
});

function Page() {
  return (
    <div>
      <PageHeader title="Assignments" />
      <div className="p-4 sm:p-6"><VendorRequests mode="assignments" /></div>
    </div>
  );
}
