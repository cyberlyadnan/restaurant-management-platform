import type { PlanTier } from '@nodedr-restaurant/types';

// Replaced by scripts/build-edition.mjs. Kept apart from ./index because the
// core services read these two values, and ./index imports every module that
// in turn uses those services.
export const EDITION: PlanTier = 'enterprise';

// true = the client runs their own copy: no platform console, no subscription
// checks, every feature of EDITION is on.
export const SELF_HOSTED: boolean = false;
