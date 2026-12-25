import type { FeatureKey, PermissionKey } from "@nodedr-restaurant/types";
import type { LucideIcon } from "lucide-react";

export const NAV_GROUPS = ["Service", "Guests", "Kitchen & stock", "Numbers", "Back office"] as const;

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  group: (typeof NAV_GROUPS)[number];
  /** Position inside the group; plans interleave, so each item carries its own. */
  order: number;
  permission?: PermissionKey;
  feature?: FeatureKey;
  /** Extra words the ⌘K search should match. */
  keywords?: string;
  hint: string;
}

/** A tab inside Settings or Stock. */
export interface SectionTab {
  label: string;
  href: string;
  permission?: PermissionKey;
  feature?: FeatureKey;
}
