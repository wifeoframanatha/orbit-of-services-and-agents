import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app/common";
import { VendorRequests } from "@/components/app/VendorRequests";
import { pageMeta } from "@/lib/page-meta";

export const Route = createFileRoute("/_authenticated/vendor/firm")({
  head: () => pageMeta("Firm", "Incoming client requirements and active firm requests in your professional workspace."),
  component: Page,
});

function Page() {
  return <div><PageHeader title="Firm" /><div className="p-4 sm:p-6"><VendorRequests mode="firm" /></div></div>;
}