// Which plan modules this build contains. In the main repository that is all of
// them. scripts/build-edition.mjs rewrites this file and ./edition.ts, and
// deletes the modules no longer listed, to produce the code a Starter,
// Professional or Premium client receives.
import { ENTERPRISE_MODULES } from './enterprise.modules';
import { PREMIUM_MODULES } from './premium.modules';
import { PROFESSIONAL_MODULES } from './professional.modules';
import { SAAS_MODULES } from './saas.modules';

export const EDITION_MODULES = [
  ...PROFESSIONAL_MODULES,
  ...PREMIUM_MODULES,
  ...ENTERPRISE_MODULES,
  ...SAAS_MODULES,
];
