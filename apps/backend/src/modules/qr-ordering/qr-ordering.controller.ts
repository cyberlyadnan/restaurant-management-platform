import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  guestPaymentIntentSchema,
  guestTableFeedbackSchema,
  publicOrderSchema,
  serviceRequestSchema,
  type GuestPaymentIntentDto,
  type GuestTableFeedbackDto,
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
  status(@Param('qrToken') qrToken: string, @Query('bill') bill?: string) {
    return this.qr.status(qrToken, typeof bill === 'string' ? bill : undefined);
  }

  // Guests reach the API through the web server, so they all count as one address
  // here. The service itself ignores repeat taps, which keeps this safe.
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @Post('public/menu/:qrToken/requests')
  request(
    @Param('qrToken') qrToken: string,
    @Body(new ZodValidationPipe(serviceRequestSchema))
    dto: {
      type: ServiceRequestType;
      note?: string;
      guestSessionToken?: string;
    },
  ) {
    return this.qr.request(
      qrToken,
      dto.type,
      dto.note,
      dto.guestSessionToken,
    );
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('public/menu/:qrToken/payment-intent')
  paymentIntent(
    @Param('qrToken') qrToken: string,
    @Body(new ZodValidationPipe(guestPaymentIntentSchema as never))
    dto: GuestPaymentIntentDto,
  ) {
    return this.qr.paymentIntent(qrToken, dto);
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('public/menu/:qrToken/feedback')
  feedback(
    @Param('qrToken') qrToken: string,
    @Body(new ZodValidationPipe(guestTableFeedbackSchema as never))
    dto: GuestTableFeedbackDto,
  ) {
    return this.qr.submitTableFeedback(qrToken, dto);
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
