import { Injectable } from '@nestjs/common';
import { round2, round3 } from '../../common/money';
import { addDays, dayKey, dayRange, previousRange } from '../../common/time';
import { PrismaService } from '../../prisma/prisma.service';
import { ReportsService } from '../reports/reports.service';
import { forecastDays } from './forecast';
import { classifyMenu } from './menu-matrix';

const MIN_HISTORY_DAYS = 14;

@Injectable()
export class InsightsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reports: ReportsService,
  ) {}

  async overview(branchId: string, from?: string, to?: string) {
    const { range, timeZone } = await this.reports.range(branchId, from, to);
    const before = previousRange(range, timeZone);
    const [current, previous, days, previousDays, heatmap] = await Promise.all([
      this.reports.totals([branchId], range),
      this.reports.totals([branchId], before),
      this.reports.byDay(branchId, range, timeZone),
      this.reports.byDay(branchId, before, timeZone),
      this.reports.byHour(branchId, range, timeZone),
    ]);
    return {
      from: range.from,
      to: range.to,
      previousFrom: before.from,
      previousTo: before.to,
      current,
      previous,
      days: days.map((d, i) => ({
        ...d,
        previous: previousDays[i]?.revenue ?? 0,
      })),
      heatmap,
    };
  }

  async menu(branchId: string, from?: string, to?: string) {
    const { range } = await this.reports.range(branchId, from, to);
    const [sold, menu] = await Promise.all([
      this.reports.items(branchId, range, 5000),
      this.prisma.menuItem.findMany({
        where: { branchId, isActive: true },
        select: {
          id: true,
          name: true,
          taxRatePercent: true,
          category: { select: { name: true } },
        },
      }),
    ]);
    const tax = new Map(menu.map((m) => [m.id, Number(m.taxRatePercent)]));
    const soldIds = new Set(sold.map((s) => s.id));
    return {
      from: range.from,
      to: range.to,
      ...classifyMenu(
        sold.map((s) => ({ ...s, taxRatePercent: tax.get(s.id) ?? 0 })),
      ),
      neverSold: menu
        .filter((m) => !soldIds.has(m.id))
        .map((m) => ({ id: m.id, name: m.name, category: m.category.name })),
    };
  }

  async forecast(branchId: string) {
    const { timeZone } = await this.reports.range(branchId);
    const today = dayKey(new Date(), timeZone);
    const first = await this.prisma.order.findFirst({
      where: { branchId, status: 'PAID', billedAt: { not: null } },
      orderBy: { billedAt: 'asc' },
      select: { billedAt: true },
    });
    const firstDay = first?.billedAt ? dayKey(first.billedAt, timeZone) : today;
    const historyDays = Math.round(
      (Date.parse(today) - Date.parse(firstDay)) / 86_400_000,
    );
    if (historyDays < MIN_HISTORY_DAYS) {
      return { ready: false as const, historyDays, needed: MIN_HISTORY_DAYS };
    }

    const range = dayRange(timeZone, addDays(today, -56), addDays(today, -1));
    const [days, items] = await Promise.all([
      this.reports.byDay(branchId, range, timeZone),
      this.prisma.$queryRaw<
        { id: string; name: string; day: string; quantity: number }[]
      >`
        SELECT mi.id, mi.name,
               to_char(o."billedAt" AT TIME ZONE 'UTC' AT TIME ZONE ${timeZone}, 'YYYY-MM-DD') AS day,
               sum(oi.quantity)::int AS quantity
        FROM order_items oi
        JOIN orders o ON o.id = oi."orderId"
        JOIN menu_items mi ON mi.id = oi."menuItemId"
        WHERE o."branchId" = ${branchId} AND o.status = 'PAID' AND mi."isActive"
          AND o."billedAt" >= ${range.start} AND o."billedAt" < ${range.end}
        GROUP BY mi.id, 3`,
    ]);

    const perItem = new Map<
      string,
      { name: string; days: Map<string, number> }
    >();
    for (const row of items) {
      const entry = perItem.get(row.id) ?? {
        name: row.name,
        days: new Map<string, number>(),
      };
      entry.days.set(row.day, row.quantity);
      perItem.set(row.id, entry);
    }
    const dishes = [...perItem].map(([id, { name, days: sold }]) => {
      const next = forecastDays(sold, firstDay, today);
      return {
        id,
        name,
        tomorrow: Math.round(next[0].expected),
        week: Math.round(next.reduce((s, d) => s + d.expected, 0)),
      };
    });

    const recipes = await this.prisma.recipeIngredient.findMany({
      where: {
        menuItemId: { in: dishes.map((d) => d.id) },
        ingredient: { isActive: true },
      },
      include: { ingredient: true },
    });
    const weekOf = new Map(dishes.map((d) => [d.id, d.week]));
    const need = new Map<
      string,
      {
        name: string;
        unit: string;
        stock: number;
        cost: number;
        needed: number;
      }
    >();
    for (const line of recipes) {
      const e = need.get(line.ingredientId) ?? {
        name: line.ingredient.name,
        unit: line.ingredient.unit,
        stock: Number(line.ingredient.currentStock),
        cost: Number(line.ingredient.costPerUnit),
        needed: 0,
      };
      e.needed += Number(line.quantity) * (weekOf.get(line.menuItemId) ?? 0);
      need.set(line.ingredientId, e);
    }

    return {
      ready: true as const,
      historyDays,
      days: forecastDays(
        new Map(days.map((d) => [d.day, d.revenue])),
        firstDay,
        today,
      ),
      dishes: dishes
        .filter((d) => d.week > 0)
        .sort((a, b) => b.week - a.week)
        .slice(0, 25),
      shortages: [...need]
        .map(([id, n]) => {
          const short = round3(Math.max(0, n.needed - n.stock));
          return {
            id,
            name: n.name,
            unit: n.unit,
            stock: n.stock,
            needed: round3(n.needed),
            short,
            cost: round2(short * n.cost),
          };
        })
        .filter((n) => n.short > 0)
        .sort((a, b) => b.cost - a.cost),
    };
  }

  // Everything here points at a record a manager can open and check. It lists
  // what is unusual; it does not accuse anyone.
  async leaks(branchId: string, from?: string, to?: string) {
    const { range } = await this.reports.range(branchId, from, to);
    const during = { gte: range.start, lt: range.end };
    const [totals, discounted, cancelled, refunds, shifts, waste] =
      await Promise.all([
        this.reports.totals([branchId], range),
        this.prisma.order.findMany({
          where: {
            branchId,
            status: 'PAID',
            billedAt: during,
            discountAmount: { gt: 0 },
          },
          select: {
            id: true,
            orderNumber: true,
            billedAt: true,
            subtotal: true,
            discountAmount: true,
            createdBy: { select: { name: true } },
            offerRedemptions: { select: { amount: true } },
          },
        }),
        this.prisma.order.findMany({
          where: { branchId, status: 'CANCELLED', createdAt: during },
          select: {
            id: true,
            orderNumber: true,
            createdAt: true,
            subtotal: true,
            createdBy: { select: { name: true } },
            kots: { select: { acceptedAt: true, readyAt: true } },
          },
        }),
        this.prisma.refund.findMany({
          where: { order: { branchId }, createdAt: during },
          select: {
            id: true,
            amount: true,
            reason: true,
            createdAt: true,
            createdBy: { select: { name: true } },
            order: { select: { orderNumber: true } },
          },
        }),
        this.prisma.registerShift.findMany({
          where: {
            branchId,
            status: 'CLOSED',
            closedAt: during,
            cashDifference: { not: 0 },
          },
          select: {
            id: true,
            closedAt: true,
            expectedCash: true,
            actualCash: true,
            cashDifference: true,
            closedBy: { select: { name: true } },
          },
        }),
        this.prisma.wasteLog.findMany({
          where: { branchId, createdAt: during },
          select: {
            quantity: true,
            unitCostAtWaste: true,
            reason: true,
            ingredient: { select: { name: true } },
          },
        }),
      ]);

    // Offer codes were approved in advance, so only what was typed in at the
    // till on top of them counts as a manual discount.
    const manual = discounted
      .map((o) => {
        const amount = round2(
          Number(o.discountAmount) -
            o.offerRedemptions.reduce((s, r) => s + Number(r.amount), 0),
        );
        return {
          id: o.id,
          bill: o.orderNumber,
          at: o.billedAt!,
          staff: o.createdBy.name,
          amount,
          percent: Number(o.subtotal)
            ? Math.round((amount / Number(o.subtotal)) * 100)
            : 0,
        };
      })
      .filter((o) => o.amount > 0);
    const afterCooking = cancelled
      .filter((o) => o.kots.some((k) => k.acceptedAt || k.readyAt))
      .map((o) => ({
        id: o.id,
        bill: o.orderNumber,
        at: o.createdAt,
        staff: o.createdBy.name,
        amount: Number(o.subtotal),
      }));
    const shortShifts = shifts
      .filter((s) => Number(s.cashDifference) < 0)
      .map((s) => ({
        id: s.id,
        bill: null,
        at: s.closedAt!,
        staff: s.closedBy?.name ?? 'Unknown',
        amount: Math.abs(Number(s.cashDifference)),
      }));
    const refunded = refunds.map((r) => ({
      id: r.id,
      bill: r.order.orderNumber,
      at: r.createdAt,
      staff: r.createdBy.name,
      amount: Number(r.amount),
      note: r.reason,
    }));
    const wasted = new Map<string, number>();
    for (const w of waste) {
      wasted.set(
        w.ingredient.name,
        (wasted.get(w.ingredient.name) ?? 0) +
          Number(w.quantity) * Number(w.unitCostAtWaste),
      );
    }

    const sum = (list: { amount: number }[]) =>
      round2(list.reduce((s, i) => s + i.amount, 0));
    const top = <T extends { amount: number }>(list: T[]) =>
      [...list].sort((a, b) => b.amount - a.amount).slice(0, 20);
    const wasteTotal = round2([...wasted.values()].reduce((a, b) => a + b, 0));
    const groups = [
      {
        key: 'discounts',
        count: manual.length,
        total: sum(manual),
        entries: top(manual),
      },
      {
        key: 'cancelled',
        count: afterCooking.length,
        total: sum(afterCooking),
        entries: top(afterCooking),
      },
      {
        key: 'refunds',
        count: refunded.length,
        total: sum(refunded),
        entries: top(refunded),
      },
      {
        key: 'cash',
        count: shortShifts.length,
        total: sum(shortShifts),
        entries: top(shortShifts),
      },
    ];
    const byStaff = new Map<
      string,
      { discounts: number; cancelled: number; refunds: number; cash: number }
    >();
    for (const [key, list] of [
      ['discounts', manual],
      ['cancelled', afterCooking],
      ['refunds', refunded],
      ['cash', shortShifts],
    ] as const) {
      for (const e of list) {
        const s = byStaff.get(e.staff) ?? {
          discounts: 0,
          cancelled: 0,
          refunds: 0,
          cash: 0,
        };
        s[key] = round2(s[key] + e.amount);
        byStaff.set(e.staff, s);
      }
    }
    const total = round2(groups.reduce((s, g) => s + g.total, 0) + wasteTotal);
    return {
      from: range.from,
      to: range.to,
      sales: totals.netSales,
      total,
      percentOfSales:
        totals.netSales > 0 ? round2((total / totals.netSales) * 100) : null,
      groups,
      waste: {
        total: wasteTotal,
        entries: [...wasted]
          .map(([name, amount]) => ({ name, amount: round2(amount) }))
          .sort((a, b) => b.amount - a.amount)
          .slice(0, 20),
      },
      staff: [...byStaff]
        .map(([name, s]) => ({
          name,
          ...s,
          total: round2(s.discounts + s.cancelled + s.refunds + s.cash),
        }))
        .sort((a, b) => b.total - a.total),
    };
  }
}
