import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  publicOrderSchema,
  serviceRequestSchema,
  type PublicOrderDto,
} from '@nodedr-restaurant/types';
import type { ServiceRequestType } from '@prisma/client';
import { BranchAuth } from '../../common/decorators/branch-auth.decorator';
import { RequireFeature } from '../../common/decorators/require-feature.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { QrOrderingService } from './qr-ordering.service';

@ApiTags('qr-ordering')
@RequireFeature('qr_ordering')
@Controller('v1')
export class QrOrderingController {
  constructor(private readonly qr: QrOrderingService) {}

  // The public routes have no account behind them, so the plan check happens
  // in the service from the table's restaurant. Tighter limits than the
  // app-wide default because these create kitchen tickets and alerts.
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('public/menu/:qrToken/order')
  order(
    @Param('qrToken') qrToken: string,
    @Body(new ZodValidationPipe(publicOrderSchema as never))
    dto: PublicOrderDto,
  ) {
    return this.qr.order(qrToken, dto);
  }

  @Get('public/menu/:qrToken/status')
  status(@Param('qrToken') qrToken: string) {
    return this.qr.status(qrToken);
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('public/menu/:qrToken/requests')
  request(
    @Param('qrToken') qrToken: string,
    @Body(new ZodValidationPipe(serviceRequestSchema))
    dto: { type: ServiceRequestType },
  ) {
    return this.qr.request(qrToken, dto.type);
  }

  @BranchAuth('orders.create')
  @Get('service-requests')
  list(@Query('branchId') branchId: string) {
    return this.qr.openRequests(branchId);
  }

  @BranchAuth('orders.create')
  @Post('service-requests/:id/resolve')
  resolve(@Query('branchId') branchId: string, @Param('id') id: string) {
    return this.qr.resolve(branchId, id);
  }
}
