import {
  CanActivate,
  ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { SessionUser } from '@nodedr-restaurant/types';
import { ALLOW_INACTIVE_KEY } from '../decorators/allow-inactive.decorator';
import { EntitlementService } from '../services/entitlement.service';

@Injectable()
export class SubscriptionGuard implements CanActivate {
  constructor(
    private readonly entitlement: EntitlementService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<
      Request & { user?: SessionUser }
    >();

    // If unauthenticated or no user, let AuthGuard handle it
    if (!request.user || !request.user.restaurantId) {
      return true;
    }

    // Safe read methods are allowed even if expired (read-only mode)
    const method = request.method.toUpperCase();
    if (['GET', 'HEAD', 'OPTIONS'].includes(method)) {
      return true;
    }

    if (
      this.reflector.getAllAndOverride<boolean>(ALLOW_INACTIVE_KEY, [
        context.getHandler(),
        context.getClass(),
      ])
    ) {
      return true;
    }

    // Mutations require active subscription
    await this.entitlement.assertActiveSubscription(request.user.restaurantId);
    return true;
  }
}
