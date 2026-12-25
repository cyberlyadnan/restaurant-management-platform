import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { EntitlementService } from '../common/services/entitlement.service';
import { SubscriptionGuard } from '../common/guards/subscription.guard';

import { BranchContextService } from '../common/services/branch-context.service';
import { FeatureGuard } from '../common/guards/feature.guard';
import { OrderExtensionsService } from '../common/extensions/order-extensions.service';
import { BranchAccessService } from '../common/services/branch-access.service';

@Global()
@Module({
  providers: [
    PrismaService,
    EntitlementService,
    SubscriptionGuard,
    FeatureGuard,
    BranchContextService,
    OrderExtensionsService,
    BranchAccessService,
  ],
  exports: [
    PrismaService,
    EntitlementService,
    SubscriptionGuard,
    FeatureGuard,
    BranchContextService,
    OrderExtensionsService,
    BranchAccessService,
  ],
})
export class PrismaModule {}
