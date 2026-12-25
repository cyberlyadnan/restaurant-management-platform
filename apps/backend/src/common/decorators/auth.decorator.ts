import { applyDecorators, UseGuards } from '@nestjs/common';
import { ApiCookieAuth } from '@nestjs/swagger';
import type { PermissionKey } from '@nodedr-restaurant/types';
import { FeatureGuard } from '../guards/feature.guard';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { PermissionsGuard } from '../guards/permissions.guard';
import { SubscriptionGuard } from '../guards/subscription.guard';
import { RequirePermission } from './permissions.decorator';

// Combines "must be logged in" + "active subscription" + "plan includes
// the feature" (when the route has @RequireFeature) + "must hold these permissions"
export const Auth = (...permissions: PermissionKey[]) =>
  applyDecorators(
    UseGuards(JwtAuthGuard, SubscriptionGuard, FeatureGuard, PermissionsGuard),
    RequirePermission(...permissions),
    ApiCookieAuth(),
  );
