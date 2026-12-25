import { Injectable } from '@nestjs/common';
import { round2 } from '../../common/money';
import { BranchContextService } from '../../common/services/branch-context.service';
import { addDays, dayKey, dayRange, startOfDay } from '../../common/time';
import { PrismaService } from '../../prisma/prisma.service';
import { ReportsService } from '../reports/reports.service';

const LATE_TICKET_MS = 20 * 60_000;
const LONG_OPEN_MS = 2 * 3_600_000;

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly context: BranchContextService,
    private readonly reports: ReportsService,
  ) {}

  /** The home screen. `withMoney` is false for staff who may not see sales. */
  async getOverview(branchId: string, withMoney: boolean) {
    const timeZone = await this.context.timeZone(branchId);
    const now = new Date();
    const today = dayKey(now, timeZone);
    const day = dayRange(timeZone, today, today);
    const elapsed = now.getTime() - day.start.getTime();
    // Compared at the same time of day: half of today against all of
    // yesterday would look like a bad day every morning.
    const upToNow = (daysAgo: number) => {
      const start = startOfDay(addDays(today, -daysAgo), timeZone);
      return { ...day, start, end: new Date(start.getTime() + elapsed) };
    };
    const paidToday = {
      branchId,
      status: 'PAID' as const,
      billedAt: { gte: day.start, lt: day.end },
    };

    const [
      totals,
      yesterday,
      lastWeek,
      hours,
      hoursYesterday,
      trend,
      types,
      payments,
      items,
      prep,
      tables,
      queue,
      open,
      recentOrders,
      late,
      longOpen,
      lowStock,
      openShifts,
    ] = await Promise.all([
      this.reports.totals([branchId], day),
      this.reports.totals([branchId], upToNow(1)),
      this.reports.totals([branchId], upToNow(7)),
      this.reports.byHour(branchId, day, timeZone),
      this.reports.byHour(
        branchId,
        dayRange(timeZone, addDays(today, -1), addDays(today, -1)),
        timeZone,
      ),
      this.reports.byDay(
        branchId,
        dayRange(timeZone, addDays(today, -13), today),
        timeZone,
      ),
      this.prisma.order.groupBy({
        by: ['type'],
        where: paidToday,
        _count: true,
        _sum: { totalAmount: true },
      }),
      this.prisma.payment.groupBy({
        by: ['method'],
        where: { order: paidToday },
        _sum: { amount: true },
      }),
      this.reports.items(branchId, day, 6),
      this.prisma.$queryRaw<{ minutes: number | null; tickets: number }[]>`
        SELECT avg(extract(epoch FROM k."readyAt" - k."createdAt") / 60)::float AS minutes,
               count(*)::int AS tickets
        FROM kots k JOIN orders o ON o.id = k."orderId"
        WHERE o."branchId" = ${branchId} AND k."readyAt" IS NOT NULL
          AND k."createdAt" >= ${day.start} AND k."createdAt" < ${day.end}`,
      this.prisma.table.groupBy({
        by: ['status'],
        where: { floor: { branchId } },
        _count: true,
      }),
      this.prisma.kot.groupBy({
        by: ['status'],
        where: {
          order: { branchId },
          status: { notIn: ['SERVED', 'CANCELLED'] },
        },
        _count: true,
      }),
      this.prisma.order.aggregate({
        where: { branchId, status: { in: ['OPEN', 'PARTIALLY_PAID'] } },
        _count: true,
        _sum: { totalAmount: true },
      }),
      this.prisma.order.findMany({
        where: { branchId, status: { not: 'CANCELLED' } },
        orderBy: { createdAt: 'desc' },
        take: 8,
        select: {
          id: true,
          orderNumber: true,
          type: true,
          status: true,
          totalAmount: true,
          createdAt: true,
          table: { select: { number: true, name: true } },
          _count: { select: { items: true } },
        },
      }),
      this.prisma.kot.count({
        where: {
          order: { branchId },
          status: { in: ['NEW', 'ACCEPTED', 'PREPARING'] },
          createdAt: { lt: new Date(now.getTime() - LATE_TICKET_MS) },
        },
      }),
      this.prisma.order.count({
        where: {
          branchId,
          status: { in: ['OPEN', 'PARTIALLY_PAID'] },
          createdAt: { lt: new Date(now.getTime() - LONG_OPEN_MS) },
        },
      }),
      this.prisma.ingredient.count({
        where: {
          branchId,
          isActive: true,
          reorderLevel: { gt: 0 },
          currentStock: { lte: this.prisma.ingredient.fields.reorderLevel },
        },
      }),
      this.prisma.registerShift.count({ where: { branchId, status: 'OPEN' } }),
    ]);

    const byHour = (rows: typeof hours) =>
      new Map(rows.map((r) => [r.hour, r]));
    const nowHours = byHour(hours);
    const beforeHours = byHour(hoursYesterday);
    const count = (rows: { status: string; _count: number }[]) =>
      Object.fromEntries(rows.map((r) => [r.status, r._count])) as Record<
        string,
        number | undefined
      >;
    const pick = (t: typeof totals) => ({
      sales: withMoney ? t.netSales : null,
      orders: t.orders,
      averageTicket: withMoney ? t.averageTicket : null,
      guests: t.guests,
    });

    return {
      asOf: now,
      today: pick(totals),
      yesterday: pick(yesterday),
      lastWeek: pick(lastWeek),
      discounts: withMoney ? totals.discounts : null,
      hours: Array.from({ length: 24 }, (_, hour) => ({
        hour,
        orders: nowHours.get(hour)?.orders ?? 0,
        ordersYesterday: beforeHours.get(hour)?.orders ?? 0,
        sales: withMoney ? (nowHours.get(hour)?.revenue ?? 0) : null,
        salesYesterday: withMoney
          ? (beforeHours.get(hour)?.revenue ?? 0)
          : null,
      })),
      trend: withMoney ? trend : trend.map((d) => ({ ...d, revenue: null })),
      types: types.map((t) => ({
        type: t.type,
        orders: t._count,
        sales: withMoney ? Number(t._sum.totalAmount ?? 0) : null,
      })),
      payments: withMoney
        ? payments.map((p) => ({
            method: p.method,
            amount: Number(p._sum.amount ?? 0),
          }))
        : [],
      topItems: items.map((i) => ({
        id: i.id,
        name: i.name,
        category: i.category,
        quantity: i.quantity,
        sales: withMoney ? i.revenue : null,
      })),
      prep: {
        minutes:
          prep[0]?.minutes == null ? null : round2(Number(prep[0].minutes)),
        tickets: prep[0]?.tickets ?? 0,
      },
      tables: count(tables),
      kitchen: count(queue),
      open: {
        orders: open._count,
        value: withMoney ? Number(open._sum.totalAmount ?? 0) : null,
      },
      alerts: { late, longOpen, lowStock, noShift: openShifts === 0 },
      recentOrders: recentOrders.map(({ totalAmount, _count: c, ...o }) => ({
        ...o,
        items: c.items,
        total: withMoney ? Number(totalAmount) : null,
      })),
    };
  }

  async getSummary(branchId: string) {
    const timeZone = await this.context.timeZone(branchId);
    const since = startOfDay(dayKey(new Date(), timeZone), timeZone);

    const [revenueAgg, ordersToday, tableCounts, kitchenQueue, recentOrders] =
      await Promise.all([
        this.prisma.order.aggregate({
          where: { branchId, status: 'PAID', billedAt: { gte: since } },
          _sum: { totalAmount: true },
        }),
        this.prisma.order.count({
          where: { branchId, createdAt: { gte: since } },
        }),
        this.prisma.table.groupBy({
          by: ['status'],
          where: { floor: { branchId } },
          _count: true,
        }),
        this.prisma.kot.groupBy({
          by: ['status'],
          where: {
            order: { branchId },
            status: { notIn: ['SERVED', 'CANCELLED'] },
          },
          _count: true,
        }),
        this.prisma.order.findMany({
          where: { branchId, status: 'PAID' },
          orderBy: { billedAt: 'desc' },
          take: 10,
          select: {
            id: true,
            orderNumber: true,
            type: true,
            totalAmount: true,
            billedAt: true,
          },
        }),
      ]);

    const tableStatusMap = Object.fromEntries(
      tableCounts.map((row) => [row.status, row._count]),
    );
    const kitchenQueueMap = Object.fromEntries(
      kitchenQueue.map((row) => [row.status, row._count]),
    );

    return {
      todayRevenue: Number(revenueAgg._sum.totalAmount ?? 0),
      todayOrders: ordersToday,
      tables: {
        available: tableStatusMap.AVAILABLE ?? 0,
        occupied: tableStatusMap.OCCUPIED ?? 0,
        reserved: tableStatusMap.RESERVED ?? 0,
        cleaning: tableStatusMap.CLEANING ?? 0,
        outOfService: tableStatusMap.OUT_OF_SERVICE ?? 0,
      },
      kitchenQueue: {
        new: kitchenQueueMap.NEW ?? 0,
        accepted: kitchenQueueMap.ACCEPTED ?? 0,
        preparing: kitchenQueueMap.PREPARING ?? 0,
        ready: kitchenQueueMap.READY ?? 0,
      },
      recentOrders,
    };
  }

  async getTrends(branchId: string, days = 14) {
    const timeZone = await this.context.timeZone(branchId);
    const firstDay = addDays(dayKey(new Date(), timeZone), -(days - 1));
    const since = startOfDay(firstDay, timeZone);

    const [orders, wasteLogs] = await Promise.all([
      this.prisma.order.findMany({
        where: { branchId, status: 'PAID', billedAt: { gte: since } },
        select: { totalAmount: true, billedAt: true },
      }),
      this.prisma.wasteLog.findMany({
        where: { branchId, createdAt: { gte: since } },
        select: { quantity: true, unitCostAtWaste: true, createdAt: true },
      }),
    ]);

    const dateKey = (d: Date) => dayKey(d, timeZone);
    const revenueByDay = new Map<string, number>();
    const wasteByDay = new Map<string, number>();
    for (let i = 0; i < days; i++) {
      const key = addDays(firstDay, i);
      revenueByDay.set(key, 0);
      wasteByDay.set(key, 0);
    }

    for (const order of orders) {
      if (!order.billedAt) continue;
      const key = dateKey(order.billedAt);
      if (revenueByDay.has(key)) {
        revenueByDay.set(
          key,
          revenueByDay.get(key)! + Number(order.totalAmount),
        );
      }
    }

    for (const log of wasteLogs) {
      const key = dateKey(log.createdAt);
      if (wasteByDay.has(key)) {
        const cost = Number(log.quantity) * Number(log.unitCostAtWaste);
        wasteByDay.set(key, wasteByDay.get(key)! + cost);
      }
    }

    return {
      revenue: [...revenueByDay.entries()].map(([date, amount]) => ({
        date,
        amount: Math.round(amount * 100) / 100,
      })),
      waste: [...wasteByDay.entries()].map(([date, cost]) => ({
        date,
        cost: Math.round(cost * 100) / 100,
      })),
    };
  }
}
