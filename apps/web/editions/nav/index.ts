// Which plans' screens this build contains. scripts/build-edition.mjs rewrites
// this file when it makes a Starter, Professional or Premium copy.
import { CORE_NAV, CORE_SETTINGS } from "./core";
import { ENTERPRISE_NAV, ENTERPRISE_SETTINGS, ENTERPRISE_STOCK } from "./enterprise";
import { PREMIUM_NAV, PREMIUM_STOCK } from "./premium";
import { PROFESSIONAL_NAV, PROFESSIONAL_STOCK } from "./professional";
import { SAAS_NAV, SAAS_SETTINGS } from "./saas";
import type { NavItem, SectionTab } from "./types";

export const NAV_ITEMS: NavItem[] = [
  ...CORE_NAV,
  ...PROFESSIONAL_NAV,
  ...PREMIUM_NAV,
  ...ENTERPRISE_NAV,
  ...SAAS_NAV,
];
export const SETTINGS_TABS: SectionTab[] = [...CORE_SETTINGS, ...ENTERPRISE_SETTINGS, ...SAAS_SETTINGS];
export const STOCK_TABS: SectionTab[] = [...PROFESSIONAL_STOCK, ...PREMIUM_STOCK, ...ENTERPRISE_STOCK];
