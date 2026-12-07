import type { Database } from "@/integrations/supabase/types";

export type RequestStatus = Database["public"]["Enums"]["request_status"];
export type AppRole = Database["public"]["Enums"]["app_role"];
export type Tone = "neutral" | "info" | "warning" | "success" | "danger" | "primary";

export const STATUS_ORDER: RequestStatus[] = [
  "new_request", "ai_analysis", "missing_documents", "under_admin_review", "ready_for_assignment",
  "assigned", "accepted", "in_progress", "submitted_for_review", "revision_required", "approved",
  "delivered", "payment_pending", "completed", "cancelled",
];

export const STATUS_LABEL: Record<RequestStatus, string> = {
  new_request: "New request",
  ai_analysis: "AI analysis",
  missing_documents: "Missing documents",
  under_admin_review: "Under admin review",
  ready_for_assignment: "Ready for assignment",
  assigned: "Assigned",
  accepted: "Accepted",
  in_progress: "In progress",
  submitted_for_review: "Submitted for review",
  revision_required: "Revision required",
  approved: "Approved",
  delivered: "Delivered",
  payment_pending: "Payment pending",
  completed: "Completed",
  cancelled: "Cancelled",
};

export function statusTone(s: string): Tone {
  switch (s) {
    case "completed": case "approved": case "paid": case "verified": case "accepted": case "success": case "available":
      return "success";
    case "cancelled": case "rejected": case "failed": case "void": case "revision_required":
      return "danger";
    case "missing_documents": case "payment_pending": case "under_admin_review": case "submitted_for_review": case "pending": case "unpaid": case "sent": case "busy":
      return "warning";
    case "in_progress": case "assigned": case "ai_analysis": case "running": case "delivered":
      return "info";
    case "ready_for_assignment": case "new_request":
      return "primary";
    default:
      return "neutral";
  }
}

export function humanize(s: string | null | undefined): string {
  if (!s) return "—";
  const label = (STATUS_LABEL as Record<string, string>)[s];
  if (label) return label;
  return s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
export function money(n: number | string | null | undefined): string {
  return inr.format(Number(n ?? 0));
}

export function fmtDate(d: string | null | undefined): string {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function fmtDateTime(d: string | null | undefined): string {
  if (!d) return "—";
  return new Date(d).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}

export const OPEN_STATUSES: RequestStatus[] = STATUS_ORDER.filter((s) => s !== "completed" && s !== "cancelled");
export const ACTIVE_TASK_STATUSES: RequestStatus[] = ["assigned", "accepted", "in_progress", "submitted_for_review", "revision_required"];

export function isOverdue(sla: string | null, status: string): boolean {
  if (!sla || status === "completed" || status === "cancelled") return false;
  return new Date(sla) < new Date(new Date().toDateString());
}

export function slaState(sla: string | null, status: string): { label: string; tone: Tone } {
  if (!sla) return { label: "No SLA", tone: "neutral" };
  if (status === "completed" || status === "cancelled") return { label: "Closed", tone: "neutral" };
  const days = Math.ceil((new Date(sla).getTime() - Date.now()) / 86400000);
  if (days < 0) return { label: `${-days}d overdue`, tone: "danger" };
  if (days <= 2) return { label: `${days}d left`, tone: "warning" };
  return { label: `${days}d left`, tone: "success" };
}
