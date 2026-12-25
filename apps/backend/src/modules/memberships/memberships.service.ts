import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  MembershipPlanDto,
  MembershipSaleDto,
} from '@nodedr-restaurant/types';
import { round2 } from '../../common/money';
import { PrismaService } from '../../prisma/prisma.service';
import { ShiftsService } from '../shifts/shifts.service';

const DAY_MS = 86_400_000;

export function membershipDiscount(
  plan: { discountPercent: unknown; maxDiscount: unknown },
  subtotal: number,
): number {
  const raw = (subtotal * Number(plan.discountPercent)) / 100;
  const cap = plan.maxDiscount === null ? Infinity : Number(plan.maxDiscount);
  return round2(Math.min(raw, cap, subtotal));
}

@Injectable()
export class MembershipsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly shifts: ShiftsService,
  ) {}

  async overview(branchId: string) {
    const now = new Date();
    const since = new Date(now.getTime() - 30 * DAY_MS);
    const [plans, active, members, sold, given] = await Promise.all([
      this.prisma.membershipPlan.findMany({
        where: { branchId },
        orderBy: { price: 'asc' },
      }),
      this.prisma.membership.groupBy({
        by: ['planId'],
        where: { branchId, startsAt: { lte: now }, endsAt: { gt: now } },
        _count: true,
      }),
      this.prisma.membership.findMany({
        where: {
          branchId,
          endsAt: { gt: new Date(now.getTime() - 60 * DAY_MS) },
        },
        orderBy: { endsAt: 'asc' },
        take: 500,
        include: {
          plan: { select: { name: true } },
          customer: { select: { id: true, name: true, phone: true } },
        },
      }),
      this.prisma.membership.aggregate({
        where: { branchId, createdAt: { gte: since } },
        _sum: { price: true },
        _count: true,
      }),
      this.prisma.order.groupBy({
        by: ['customerId'],
        where: {
          branchId,
          status: 'PAID',
          memberDiscountAmount: { gt: 0 },
        },
        _sum: { memberDiscountAmount: true, totalAmount: true },
        _count: true,
      }),
    ]);
    const running = new Map(active.map((a) => [a.planId, a._count]));
    const use = new Map(given.map((g) => [g.customerId, g]));
    return {
      plans: plans.map((p) => ({
        ...p,
        price: Number(p.price),
        discountPercent: Number(p.discountPercent),
        maxDiscount: p.maxDiscount === null ? null : Number(p.maxDiscount),
        members: running.get(p.id) ?? 0,
      })),
      members: members.map((m) => ({
        id: m.id,
        plan: m.plan.name,
        customer: m.customer,
        price: Number(m.price),
        startsAt: m.startsAt,
        endsAt: m.endsAt,
        bills: use.get(m.customerId)?._count ?? 0,
        spent: Number(use.get(m.customerId)?._sum.totalAmount ?? 0),
        saved: Number(use.get(m.customerId)?._sum.memberDiscountAmount ?? 0),
      })),
      activeMembers: active.reduce((sum, a) => sum + a._count, 0),
      soldLast30: { count: sold._count, amount: Number(sold._sum.price ?? 0) },
      discountGiven: round2(
        given.reduce(
          (sum, g) => sum + Number(g._sum.memberDiscountAmount ?? 0),
          0,
        ),
      ),
      memberSales: round2(
        given.reduce((sum, g) => sum + Number(g._sum.totalAmount ?? 0), 0),
      ),
    };
  }

  async savePlan(branchId: string, dto: MembershipPlanDto, id?: string) {
    if (!id)
      return this.prisma.membershipPlan.create({ data: { ...dto, branchId } });
    const { count } = await this.prisma.membershipPlan.updateMany({
      where: { id, branchId },
      data: dto,
    });
    if (count === 0) throw new NotFoundException('Membership not found');
    return { ok: true };
  }

  async sell(branchId: string, userId: string, dto: MembershipSaleDto) {
    const plan = await this.prisma.membershipPlan.findFirst({
      where: { id: dto.planId, branchId, isActive: true },
    });
    if (!plan) throw new BadRequestException('This membership is not on sale');
    return this.prisma.$transaction(async (tx) => {
      const customer =
        (await tx.customer.findFirst({
          where: { branchId, phone: dto.phone },
        })) ??
        (await tx.customer.create({
          data: { branchId, name: dto.name, phone: dto.phone },
        }));
      // A renewal bought early starts when the running one ends.
      const running = await tx.membership.findFirst({
        where: { customerId: customer.id, endsAt: { gt: new Date() } },
        orderBy: { endsAt: 'desc' },
      });
      const startsAt = running?.endsAt ?? new Date();
      const membership = await tx.membership.create({
        data: {
          branchId,
          planId: plan.id,
          customerId: customer.id,
          price: plan.price,
          method: dto.method,
          startsAt,
          endsAt: new Date(startsAt.getTime() + plan.validDays * DAY_MS),
          soldById: userId,
        },
      });
      if (dto.method === 'CASH' && Number(plan.price) > 0)
        await this.shifts.recordOtherCash(
          tx,
          branchId,
          userId,
          Number(plan.price),
          `Membership: ${plan.name}`,
        );
      return { id: membership.id, startsAt, endsAt: membership.endsAt };
    });
  }

  private running(branchId: string, customerId: string) {
    const now = new Date();
    return this.prisma.membership.findFirst({
      where: {
        branchId,
        customerId,
        startsAt: { lte: now },
        endsAt: { gt: now },
      },
      orderBy: { endsAt: 'asc' },
      include: { plan: true },
    });
  }

  async forCustomer(branchId: string, customerId: string, subtotal: number) {
    const membership = await this.running(branchId, customerId);
    if (!membership) return { membership: null };
    return {
      membership: {
        plan: membership.plan.name,
        endsAt: membership.endsAt,
        discount: membershipDiscount(membership.plan, subtotal),
      },
    };
  }

  async discount(branchId: string, customerId: string, subtotal: number) {
    const membership = await this.running(branchId, customerId);
    if (!membership)
      throw new BadRequestException('This guest has no running membership');
    return membershipDiscount(membership.plan, subtotal);
  }
}
