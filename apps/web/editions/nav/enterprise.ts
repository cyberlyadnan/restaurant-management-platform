import { Store } from "lucide-react";
import type { NavItem, SectionTab } from "./types";

export const ENTERPRISE_NAV: NavItem[] = [
  { label: "Outlets", href: "/outlets", icon: Store, group: "Numbers", order: 2, permission: "insights.view", feature: "multi_branch", hint: "Compare every outlet", keywords: "branches multi compare chain" },
];

export const ENTERPRISE_SETTINGS: SectionTab[] = [
  { label: "Roles", href: "/settings/roles", permission: "roles.manage", feature: "custom_roles" },
  { label: "Audit log", href: "/settings/audit-log", permission: "audit_log.view", feature: "audit_log" },
  { label: "API keys", href: "/settings/api-keys", feature: "api_access" },
];

export const ENTERPRISE_STOCK: SectionTab[] = [
  { label: "Procurement", href: "/inventory/procurement", feature: "procurement" },
];
