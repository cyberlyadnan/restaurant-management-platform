import { SetMetadata } from '@nestjs/common';
import type { FeatureKey } from '@nodedr-restaurant/types';

export const FEATURE_KEY = 'required_feature';

// Put on a controller (or one handler, which wins) to make it available only
// to restaurants whose plan includes the feature. Enforced by FeatureGuard,
// which every @Auth() route already runs.
export const RequireFeature = (feature: FeatureKey) =>
  SetMetadata(FEATURE_KEY, feature);
