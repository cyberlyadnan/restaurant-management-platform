import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { FeatureKey } from '@nodedr-restaurant/types';
import { FEATURE_KEY } from '../decorators/require-feature.decorator';
import { EntitlementService } from '../services/entitlement.service';
import type { AuthenticatedRequest } from '../types/authenticated-request';

@Injectable()
export class FeatureGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly entitlement: EntitlementService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const feature = this.reflector.getAllAndOverride<FeatureKey | undefined>(
      FEATURE_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!feature) return true;

    const { user } = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!user) return true; // JwtAuthGuard runs first and already rejected this
    await this.entitlement.assertFeature(user.restaurantId, feature);
    return true;
  }
}
