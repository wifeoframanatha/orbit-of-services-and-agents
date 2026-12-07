import type { RequestStatus } from "./format";

export function isFirmIncoming(status: RequestStatus) { return status === "assigned"; }
export function isVendorAssignment(status: RequestStatus) {
  return ["accepted", "in_progress", "submitted_for_review", "revision_required", "approved", "delivered", "payment_pending", "completed"].includes(status);
}
export function isActiveAssignment(status: RequestStatus) {
  return isVendorAssignment(status) && status !== "completed";
}
export function companyInitials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((word) => word[0] ?? "").join("").toUpperCase() || "CO";
}