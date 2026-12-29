import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  onlineOrderDecisionSchema,
  onlineOrderSchema,
  siteBookingSchema,
  siteSchema,
  type OnlineOrderDecision,
  type OnlineOrderDto,
  type SessionUser,
  type SiteBookingDto,
  type SiteDto,
} from '@nodedr-restaurant/types';
import { BranchAuth } from '../../common/decorators/branch-auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequireFeature } from '../../common/decorators/require-feature.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { StorefrontService } from './storefront.service';

@ApiTags('storefront')
@RequireFeature('storefront')
@Controller('v1')
export class StorefrontController {
  constructor(private readonly storefront: StorefrontService) {}

  @BranchAuth('settings.manage')
  @Get('storefront')
  settings(@Query('branchId') branchId: string) {
    return this.storefront.settings(branchId);
  }

  @BranchAuth('settings.manage')
  @Put('storefront')
  save(
    @Query('branchId') branchId: string,
    @Body(new ZodValidationPipe(siteSchema as never)) dto: SiteDto,
  ) {
    return this.storefront.save(branchId, dto);
  }

  @BranchAuth('orders.create')
  @Get('online-orders')
  inbox(@Query('branchId') branchId: string) {
    return this.storefront.inbox(branchId);
  }

  @BranchAuth('orders.create')
  @Post('online-orders/:id/decision')
  decide(
    @Query('branchId') branchId: string,
    @Param('id') id: string,
    @CurrentUser() user: SessionUser,
    @Body(new ZodValidationPipe(onlineOrderDecisionSchema))
    dto: OnlineOrderDecision,
  ) {
    return this.storefront.decide(branchId, id, user.id, dto);
  }

  // No account behind these: the plan is checked from the site's restaurant,
  // and writes are rationed because each one alerts the team.
  @Get('public/sites/:slug')
  page(@Param('slug') slug: string) {
    return this.storefront.page(slug);
  }

  @Throttle({ default: { limit: 6, ttl: 60_000 } })
  @Post('public/sites/:slug/orders')
  place(
    @Param('slug') slug: string,
    @Body(new ZodValidationPipe(onlineOrderSchema as never))
    dto: OnlineOrderDto,
  ) {
    return this.storefront.place(slug, dto);
  }

  @Throttle({ default: { limit: 4, ttl: 60_000 } })
  @Post('public/sites/:slug/bookings')
  book(
    @Param('slug') slug: string,
    @Body(new ZodValidationPipe(siteBookingSchema as never))
    dto: SiteBookingDto,
  ) {
    return this.storefront.book(slug, dto);
  }

  @Get('public/online-orders/:token')
  track(@Param('token') token: string) {
    return this.storefront.track(token);
  }
}
