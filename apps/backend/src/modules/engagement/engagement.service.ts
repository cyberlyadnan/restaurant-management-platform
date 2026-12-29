import { Injectable, NotFoundException } from '@nestjs/common';
import { round2 } from '../../common/money';
import { BranchContextService } from '../../common/services/branch-context.service';
import { dayKey } from '../../common/time';
import { PrismaService } from '../../prisma/prisma.service';
import { daysUntilAnnual, segmentOf } from './segments';

@Injectable()
export class EngagementService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly context: BranchContextService,
  ) {}

  async overview(branchId: string) {
    const [timeZone, customers, visits] = await Promise.all([
      this.context.timeZone(branchId),
      this.prisma.customer.findMany({
        where: { branchId },
        select: {
          id: true,
          name: true,
          phone: true,
          birthday: true,
          anniversary: true,
          loyaltyPoints: true,
          marketingOptIn: true,
          source: true,
          lastQrCheckInAt: true,
          lastContactedAt: true,
        },
      }),
      this.prisma.order.groupBy({
        by: ['customerId'],
        where: { branchId, status: 'PAID', customerId: { not: null } },
        _count: true,
        _sum: { totalAmount: true },
        _max: { billedAt: true },
      }),
    ]);
    const now = new Date();
    const today = dayKey(now, timeZone);
    const stats = new Map(visits.map((v) => [v.customerId, v]));
    const guests = customers.flatMap((c) => {
      const s = stats.get(c.id);
      const last = s?._max.billedAt;
      if (!s || !last) return [];
      const spent = round2(Number(s._sum.totalAmount ?? 0));
      return [
        {
          id: c.id,
          name: c.name,
          phone: c.phone,
          loyaltyPoints: c.loyaltyPoints,
          lastContactedAt: c.lastContactedAt,
          visits: s._count,
          spent,
          averageBill: round2(spent / s._count),
          lastVisit: last,
          segment: segmentOf(s._count, last, now),
        },
      ];
    });

    const segments = (
      ['CHAMPION', 'REGULAR', 'NEW', 'AT_RISK', 'LOST'] as const
    ).map((segment) => {
      const list = guests.filter((g) => g.segment === segment);
      return {
        segment,
        count: list.length,
        spent: round2(list.reduce((s, g) => s + g.spent, 0)),
      };
    });
    const occasions = customers
      .flatMap((c) =>
        (
          [
            ['BIRTHDAY', c.birthday],
            ['ANNIVERSARY', c.anniversary],
          ] as const
        ).flatMap(([type, date]) =>
          date
            ? [
                {
                  id: c.id,
                  name: c.name,
                  phone: c.phone,
                  lastContactedAt: c.lastContactedAt,
                  type,
                  inDays: daysUntilAnnual(date, today),
                },
              ]
            : [],
        ),
      )
      .filter((o) => o.inDays <= 14)
      .sort((a, b) => a.inDays - b.inDays);

    const qrCheckIns = customers
      .filter(
        (c) =>
          (c.source === 'QR_TABLE' || c.lastQrCheckInAt) &&
          c.marketingOptIn &&
          !stats.has(c.id),
      )
      .map((c) => ({
        id: c.id,
        name: c.name,
        phone: c.phone,
        birthday: c.birthday,
        lastQrCheckInAt: c.lastQrCheckInAt,
        lastContactedAt: c.lastContactedAt,
      }));

    return {
      segments,
      guests: guests.sort((a, b) => b.spent - a.spent).slice(0, 500),
      occasions,
      qrCheckIns: qrCheckIns.slice(0, 100),
      withoutVisits: customers.length - guests.length,
    };
  }

  async markContacted(branchId: string, id: string) {
    const { count } = await this.prisma.customer.updateMany({
      where: { id, branchId },
      data: { lastContactedAt: new Date() },
    });
    if (count === 0) throw new NotFoundException('Guest not found');
    return { ok: true };
  }
}
