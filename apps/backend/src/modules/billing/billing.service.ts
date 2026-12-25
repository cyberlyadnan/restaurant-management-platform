import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  RestaurantBillingOverview,
  RestaurantUpgradeDto,
} from '@nodedr-restaurant/types';
import { AuditService } from '../../audit/audit.service';
import { EntitlementService } from '../../common/services/entitlement.service';
import { PrismaService } from '../../prisma/prisma.service';
import {
  nextInvoiceNumber,
  periodEnd,
  priceFor,
  withdrawPending,
} from './plan-pricing';

@Injectable()
export class BillingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly entitlement: EntitlementService,
    private readonly audit: AuditService,
  ) {}

  async getOverview(restaurantId: string): Promise<RestaurantBillingOverview> {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id: restaurantId },
      include: {
        subscriptions: {
          orderBy: { endDate: 'desc' },
          include: { plan: true },
        },
      },
    });

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    const now = new Date();
    const pending =
      restaurant.subscriptions.find((s) => s.status === 'PENDING_PAYMENT') ??
      null;
    const started = restaurant.subscriptions.filter(
      (s) => s.status !== 'PENDING_PAYMENT',
    );
    const latestSub =
      started.find(
        (s) =>
          (s.status === 'ACTIVE' || s.status === 'TRIAL') && s.endDate >= now,
      ) ??
      started[0] ??
      null;
    const daysRemaining = latestSub
      ? Math.max(
          0,
          Math.ceil(
            (new Date(latestSub.endDate).getTime() - now.getTime()) /
              (1000 * 60 * 60 * 24),
          ),
        )
      : 0;

    const [
      branchCount,
      userCount,
      tableCount,
      productCount,
      invoices,
      payments,
      availablePlans,
      entitlements,
    ] = await Promise.all([
      this.prisma.branch.count({ where: { restaurantId, isActive: true } }),
      this.prisma.user.count({ where: { restaurantId, isActive: true } }),
      this.prisma.table.count({
        where: { floor: { branch: { restaurantId } } },
      }),
      this.prisma.menuItem.count({
        where: { branch: { restaurantId }, isActive: true },
      }),
      this.prisma.subscriptionInvoice.findMany({
        where: { restaurantId },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
      this.prisma.subscriptionPayment.findMany({
        where: { restaurantId },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
      this.prisma.plan.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
      }),
      this.entitlement.getEntitlements(restaurantId),
    ]);

    const activePlan = latestSub?.plan ?? null;

    return {
      subscription: latestSub
        ? {
            id: latestSub.id,
            status: latestSub.status,
            planName: latestSub.plan.name,
            planSlug: latestSub.plan.slug,
            billingPeriod: latestSub.billingPeriod,
            startDate: latestSub.startDate.toISOString(),
            endDate: latestSub.endDate.toISOString(),
            trialEndsAt: latestSub.trialEndsAt
              ? latestSub.trialEndsAt.toISOString()
              : null,
            daysRemaining,
            isTrial: latestSub.status === 'TRIAL',
            isAutoRenew: latestSub.isAutoRenew,
          }
        : null,
      plan: activePlan
        ? {
            id: activePlan.id,
            name: activePlan.name,
            slug: activePlan.slug,
            description: activePlan.description,
            monthlyPrice: Number(activePlan.monthlyPrice),
            quarterlyPrice: activePlan.quarterlyPrice
              ? Number(activePlan.quarterlyPrice)
              : null,
            halfYearlyPrice: activePlan.halfYearlyPrice
              ? Number(activePlan.halfYearlyPrice)
              : null,
            yearlyPrice: Number(activePlan.yearlyPrice),
            currency: activePlan.currency,
            trialDays: activePlan.trialDays,
            isActive: activePlan.isActive,
            isPopular: activePlan.isPopular,
            sortOrder: activePlan.sortOrder,
            maxBranches: activePlan.maxBranches,
            maxUsers: activePlan.maxUsers,
            maxTables: activePlan.maxTables,
            maxProducts: activePlan.maxProducts,
            features: activePlan.features,
            createdAt: activePlan.createdAt.toISOString(),
            updatedAt: activePlan.updatedAt.toISOString(),
          }
        : null,
      usage: {
        branches: branchCount,
        users: userCount,
        tables: tableCount,
        products: productCount,
      },
      limits: activePlan
        ? {
            maxBranches: activePlan.maxBranches,
            maxUsers: activePlan.maxUsers,
            maxTables: activePlan.maxTables,
            maxProducts: activePlan.maxProducts,
          }
        : {
            maxBranches: 1,
            maxUsers: 5,
            maxTables: 15,
            maxProducts: 150,
          },
      features: entitlements.features,
      pendingUpgrade: pending
        ? {
            id: pending.id,
            planName: pending.plan.name,
            amount: Number(pending.amount),
            requestedAt: pending.createdAt.toISOString(),
          }
        : null,
      invoices: invoices.map((inv) => ({
        id: inv.id,
        invoiceNumber: inv.invoiceNumber,
        subscriptionId: inv.subscriptionId ?? '',
        restaurantId: inv.restaurantId,
        amount: Number(inv.subtotal),
        tax: Number(inv.taxAmount),
        total: Number(inv.totalAmount),
        currency: inv.currency,
        status: inv.status,
        periodStart: inv.billingPeriodStart
          ? inv.billingPeriodStart.toISOString()
          : inv.createdAt.toISOString(),
        periodEnd: inv.billingPeriodEnd
          ? inv.billingPeriodEnd.toISOString()
          : inv.createdAt.toISOString(),
        dueDate: inv.dueDate
          ? inv.dueDate.toISOString()
          : inv.createdAt.toISOString(),
        paidAt: inv.paidAt ? inv.paidAt.toISOString() : null,
        notes: inv.notes,
        createdAt: inv.createdAt.toISOString(),
      })),
      payments: payments.map((pmt) => ({
        id: pmt.id,
        restaurantId: pmt.restaurantId,
        subscriptionId: pmt.subscriptionId,
        amount: Number(pmt.amount),
        currency: pmt.currency,
        method: pmt.method,
        status: pmt.status === 'SUCCESS' ? 'COMPLETED' : (pmt.status as any),
        reference: pmt.reference,
        notes: pmt.notes,
        createdAt: pmt.createdAt.toISOString(),
      })),
      availablePlans: availablePlans.map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        description: p.description,
        monthlyPrice: Number(p.monthlyPrice),
        quarterlyPrice: p.quarterlyPrice ? Number(p.quarterlyPrice) : null,
        halfYearlyPrice: p.halfYearlyPrice ? Number(p.halfYearlyPrice) : null,
        yearlyPrice: Number(p.yearlyPrice),
        currency: p.currency,
        trialDays: p.trialDays,
        isActive: p.isActive,
        isPopular: p.isPopular,
        sortOrder: p.sortOrder,
        maxBranches: p.maxBranches,
        maxUsers: p.maxUsers,
        maxTables: p.maxTables,
        maxProducts: p.maxProducts,
        features: p.features,
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString(),
      })),
    };
  }

  // A plan change is a request, not a switch: nothing is unlocked until the
  // platform team confirms the payment (PlatformSubscriptionsController).
  async upgradePlan(
    restaurantId: string,
    actorId: string,
    dto: RestaurantUpgradeDto,
  ) {
    const plan = await this.prisma.plan.findUnique({
      where: { slug: dto.planSlug },
    });
    if (!plan || !plan.isActive) {
      throw new BadRequestException(
        'Selected plan is invalid or no longer active',
      );
    }

    const amount = priceFor(plan, dto.billingPeriod);
    const startDate = new Date();
    const endDate = periodEnd(startDate, dto.billingPeriod);

    const { subscription, invoice } = await this.prisma.$transaction(
      async (tx) => {
        await withdrawPending(tx, restaurantId);
        const subscription = await tx.subscription.create({
          data: {
            restaurantId,
            planId: plan.id,
            status: 'PENDING_PAYMENT',
            billingPeriod: dto.billingPeriod,
            amount,
            currency: plan.currency,
            startDate,
            endDate,
            isAutoRenew: true,
          },
        });
        const invoice = await tx.subscriptionInvoice.create({
          data: {
            invoiceNumber: await nextInvoiceNumber(tx),
            subscriptionId: subscription.id,
            restaurantId,
            subtotal: amount,
            totalAmount: amount,
            currency: plan.currency,
            status: 'ISSUED',
            billingPeriodStart: startDate,
            billingPeriodEnd: endDate,
            dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            notes: `${plan.name} plan (${dto.billingPeriod.toLowerCase().replace('_', '-')})`,
          },
        });
        return { subscription, invoice };
      },
    );

    await this.audit.record({
      userId: actorId,
      action: 'subscription.upgrade_requested',
      entity: 'Subscription',
      entityId: subscription.id,
      metadata: {
        planName: plan.name,
        billingPeriod: dto.billingPeriod,
        amount,
        invoiceNumber: invoice.invoiceNumber,
      },
    });

    return this.getOverview(restaurantId);
  }
}
