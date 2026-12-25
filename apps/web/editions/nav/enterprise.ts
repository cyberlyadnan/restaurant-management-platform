import { Store } from "lucide-react";
import type { NavItem } from "./types";

export const ENTERPRISE_NAV: NavItem[] = [
  { label: "Outlets", href: "/outlets", icon: Store, group: "Numbers", order: 2, permission: "insights.view", feature: "multi_branch", hint: "Compare every outlet", keywords: "branches multi compare chain" },
];
