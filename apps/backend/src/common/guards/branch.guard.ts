import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { BranchAccessService } from '../services/branch-access.service';
import type { AuthenticatedRequest } from '../types/authenticated-request';

// Checks `?branchId=` once, before the handler, so a route cannot forget it.
@Injectable()
export class BranchGuard implements CanActivate {
  constructor(private readonly branchAccess: BranchAccessService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const { branchId } = req.query;
    if (typeof branchId !== 'string' || !branchId) {
      throw new BadRequestException('branchId is required');
    }
    await this.branchAccess.assertAccess(
      req.user.restaurantId,
      branchId,
      req.user.id,
    );
    return true;
  }
}
