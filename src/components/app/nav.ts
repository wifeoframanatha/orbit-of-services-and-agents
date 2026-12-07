import {
  LayoutDashboard, FileText, KanbanSquare, Users, Building2, BriefcaseBusiness, Package, Wallet, Bot, Workflow, ScrollText, Settings,
  FilePlus2, Receipt, UserCog, Coins, ClipboardList, Bell, type LucideIcon,
} from "lucide-react";
import type { AppRole } from "@/lib/format";

export type NavItem = { label: string; to: string; icon: LucideIcon; exact?: boolean };
export type NavGroup = { label: string; items: NavItem[] };
export type Workspace = { role: AppRole; label: string; base: string; groups: NavGroup[] };

export const WORKSPACES: Workspace[] = [
  {
    role: "admin", label: "Operations Console", base: "/admin",
    groups: [
      { label: "Overview", items: [{ label: "Dashboard", to: "/admin", icon: LayoutDashboard, exact: true }] },
      { label: "Service delivery", items: [
        { label: "Service requests", to: "/admin/requests", icon: FileText },
        { label: "Task board", to: "/admin/tasks", icon: KanbanSquare },
      ] },
      { label: "Directory", items: [
        { label: "Clients", to: "/admin/clients", icon: Building2 },
        { label: "Vendors", to: "/admin/vendors", icon: Users },
        { label: "Service catalogue", to: "/admin/services", icon: Package },
      ] },
      { label: "Finance", items: [{ label: "Invoices & payouts", to: "/admin/finance", icon: Wallet }] },
      { label: "Automation", items: [
        { label: "AI control centre", to: "/admin/ai", icon: Bot },
        { label: "Workflows", to: "/admin/workflows", icon: Workflow },
      ] },
      { label: "Administration", items: [
        { label: "Audit log", to: "/admin/audit", icon: ScrollText },
        { label: "Settings", to: "/admin/settings", icon: Settings },
      ] },
    ],
  },
  {
    role: "client", label: "Client Portal", base: "/client",
    groups: [
      { label: "Overview", items: [{ label: "Dashboard", to: "/client", icon: LayoutDashboard, exact: true }] },
      { label: "Services", items: [
        { label: "My requests", to: "/client/requests", icon: ClipboardList },
        { label: "New request", to: "/client/new", icon: FilePlus2 },
      ] },
      { label: "Account", items: [
        { label: "Company profile", to: "/client/company", icon: Building2 },
        { label: "Invoices & payments", to: "/client/invoices", icon: Receipt },
      ] },
    ],
  },
  {
    role: "vendor", label: "Delivery Workspace", base: "/vendor",
    groups: [
      { label: "Overview", items: [{ label: "Dashboard", to: "/vendor", icon: LayoutDashboard, exact: true }] },
      { label: "Work", items: [{ label: "Firm", to: "/vendor/firm", icon: Building2 }, { label: "Assignments", to: "/vendor/tasks", icon: BriefcaseBusiness }] },
      { label: "Account", items: [
        { label: "Profile & credentials", to: "/vendor/profile", icon: UserCog },
        { label: "Earnings", to: "/vendor/earnings", icon: Coins },
      ] },
    ],
  },
];

export const SHARED_ITEMS: NavItem[] = [{ label: "Notifications", to: "/notifications", icon: Bell }];

export function workspaceForPath(path: string, roles: AppRole[]): Workspace {
  const byPath = WORKSPACES.find((w) => path === w.base || path.startsWith(w.base + "/"));
  if (byPath && roles.includes(byPath.role)) return byPath;
  return WORKSPACES.find((w) => roles.includes(w.role)) ?? WORKSPACES[1]!;
}

export function requestPath(role: AppRole): "/admin/requests/$id" | "/client/requests/$id" | "/vendor/tasks/$id" {
  return role === "admin" ? "/admin/requests/$id" : role === "vendor" ? "/vendor/tasks/$id" : "/client/requests/$id";
}
