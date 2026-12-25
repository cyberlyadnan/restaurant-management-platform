import {
  BadRequestException,
  Body,
  Controller,
  ConflictException,
  Get,
  NotFoundException,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  approveSubscriptionSchema,
  type PlatformSessionUser,
  type SubscriptionPaymentMethod,
} from '@nodedr-restaurant/types';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { periodEnd, withdrawPending } from '../modules/billing/plan-pricing';
import { PrismaService } from '../prisma/prisma.service';
import { PlatformAuthGuard } from './auth/platform-auth.guard';
import { AlsoAllow } from './auth/platform-roles.decorator';
import { CurrentPlatformUser } from './auth/current-platform-user.decorator';

@ApiTags('platform-subscriptions')
@UseGuards(PlatformAuthGuard)
@Controller('v1/platform/subscriptions')
export class PlatformSubscriptionsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@Query('status') status?: string) {
    const where: any = {};
    if (status) {
      where.status = status;
    }

    return this.prisma.subscription.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        restaurant: {
          select: {
            id: true,
            name: true,
            ownerName: true,
            ownerEmail: true,
            status: true,
          },
        },
        plan: true,
      },
    });
  }

  // Turns a tenant's upgrade request into their live plan once the money is in.
  @AlsoAllow('PLATFORM_FINANCE')
  @Post(':id/approve')
  async approve(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(approveSubscriptionSchema))
    dto: { method: SubscriptionPaymentMethod; reference?: string },
    @CurrentPlatformUser() platformUser: PlatformSessionUser,
  ) {
    const pending = await this.prisma.subscription.findUnique({
      where: { id },
      include: { plan: true },
    });
    if (!pending) throw new NotFoundException('Subscription not found');

    const now = new Date();
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.subscription.updateMany({
        where: { id, status: 'PENDING_PAYMENT' },
        data: {
          status: 'ACTIVE',
          startDate: now,
          endDate: periodEnd(now, pending.billingPeriod),
        },
      });
      if (count === 0) {
        throw new ConflictException('This request was already handled');
      }
      await tx.subscription.updateMany({
        where: {
          restaurantId: pending.restaurantId,
          id: { not: id },
          status: { in: ['ACTIVE', 'TRIAL'] },
        },
        data: { status: 'CANCELLED', cancelledAt: now },
      });
      await withdrawPending(tx, pending.restaurantId, id);
      await tx.restaurant.update({
        where: { id: pending.restaurantId },
        data: { status: 'ACTIVE' },
      });
      const payment = await tx.subscriptionPayment.create({
        data: {
          restaurantId: pending.restaurantId,
          subscriptionId: id,
          amount: pending.amount,
          currency: pending.currency,
          method: dto.method,
          reference: dto.reference,
          recordedById: platformUser.id,
        },
      });
      await tx.subscriptionInvoice.updateMany({
        where: { subscriptionId: id, status: 'ISSUED' },
        data: { status: 'PAID', paidAt: now, paymentId: payment.id },
      });
      await tx.platformAuditLog.create({
        data: {
          platformUserId: platformUser.id,
          action: 'UPGRADE_APPROVED',
          targetType: 'SUBSCRIPTION',
          targetId: id,
          metadata: {
            plan: pending.plan.name,
            amount: Number(pending.amount),
            reference: dto.reference,
          },
        },
      });
      return tx.subscription.findUniqueOrThrow({
        where: { id },
        include: { plan: true },
      });
    });
  }

  @Post(':id/cancel')
  async cancel(
    @Param('id') id: string,
    @Body('reason') reason: string,
    @CurrentPlatformUser() platformUser: PlatformSessionUser,
  ) {
    // An unpaid upgrade request leaves an open invoice behind; void it too.
    await this.prisma.subscriptionInvoice.updateMany({
      where: { subscriptionId: id, status: 'ISSUED' },
      data: { status: 'VOID' },
    });
    const subscription = await this.prisma.subscription.update({
      where: { id },
      data: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
        notes: reason ? `Cancelled: ${reason}` : 'Cancelled by platform admin',
      },
    });

    await this.prisma.platformAuditLog.create({
      data: {
        platformUserId: platformUser.id,
        action: 'SUBSCRIPTION_CANCELLED',
        targetType: 'SUBSCRIPTION',
        targetId: id,
        metadata: { reason },
      },
    });

    return subscription;
  }

  @Post(':id/extend')
  async extend(
    @Param('id') id: string,
    @Body('days') days: number,
    @CurrentPlatformUser() platformUser: PlatformSessionUser,
  ) {
    if (
      days !== undefined &&
      (!Number.isInteger(days) || days < 1 || days > 3650)
    ) {
      throw new BadRequestException(
        'Enter a number of days between 1 and 3650',
      );
    }
    const existing = await this.prisma.subscription.findUnique({
      where: { id },
    });
    if (!existing) throw new NotFoundException('Subscription not found');

    if (existing.status === 'PENDING_PAYMENT') {
      throw new BadRequestException(
        'Confirm the payment before extending this subscription',
      );
    }
    // A plan that lapsed last month gets its days from today, not from the past.
    const newEndDate = new Date(
      Math.max(existing.endDate.getTime(), Date.now()),
    );
    newEndDate.setDate(newEndDate.getDate() + (days || 30));

    const subscription = await this.prisma.subscription.update({
      where: { id },
      data: {
        endDate: newEndDate,
        status: 'ACTIVE',
      },
    });

    // Update restaurant to ACTIVE if was expired
    await this.prisma.restaurant.update({
      where: { id: existing.restaurantId },
      data: { status: 'ACTIVE' },
    });

    await this.prisma.platformAuditLog.create({
      data: {
        platformUserId: platformUser.id,
        action: 'SUBSCRIPTION_EXTENDED',
        targetType: 'SUBSCRIPTION',
        targetId: id,
        metadata: { addedDays: days, newEndDate },
      },
    });

    return subscription;
  }
}
