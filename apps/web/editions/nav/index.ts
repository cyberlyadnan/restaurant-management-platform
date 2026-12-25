// Which plans' screens this build contains. scripts/build-edition.mjs rewrites
// this file when it makes a Starter, Professional or Premium copy.
import { CORE_NAV } from "./core";
import { ENTERPRISE_NAV } from "./enterprise";
import { PREMIUM_NAV } from "./premium";
import { PROFESSIONAL_NAV } from "./professional";
import { SAAS_NAV } from "./saas";
import type { NavItem } from "./types";

export const NAV_ITEMS: NavItem[] = [
  ...CORE_NAV,
  ...PROFESSIONAL_NAV,
  ...PREMIUM_NAV,
  ...ENTERPRISE_NAV,
  ...SAAS_NAV,
];
