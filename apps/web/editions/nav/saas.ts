import { BRAND } from "@/lib/brand";
import { CreditCard, LifeBuoy } from "lucide-react";
import type { NavItem, SectionTab } from "./types";

export const SAAS_NAV: NavItem[] = [
  { label: "Plan & billing", href: "/settings/billing", icon: CreditCard, group: "Back office", order: 7, permission: "settings.manage", hint: "Your plan, invoices and upgrades", keywords: "subscription upgrade invoice" },
  { label: "Help", href: "/support", icon: LifeBuoy, group: "Back office", order: 8, permission: "settings.manage", hint: `Ask the ${BRAND} team`, keywords: "support ticket contact" },
];

export const SAAS_SETTINGS: SectionTab[] = [
  { label: "Plan & billing", href: "/settings/billing", permission: "settings.manage" },
];
