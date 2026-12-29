import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { round2 } from '../../common/money';
import { BranchContextService } from '../../common/services/branch-context.service';
import { addDays, dayRange, type DayRange } from '../../common/time';
import { PrismaService } from '../../prisma/prisma.service';

const num = (v: unknown) => round2(Number(v ?? 0));

// Every figure is grouped in SQL: a busy outlet has tens of thousands of order
// lines a month, too many to pull into Node to add up. Timestamps are stored
// as UTC without a zone, hence the double AT TIME ZONE.
@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly context: BranchContextService,
  ) {}

  async range(branchId: string, from?: string, to?: string, fallbackDays = 30) {
    const timeZone = await this.context.timeZone(branchId);
    return { timeZone, range: dayRange(timeZone, from, to, fallbackDays) };
  }

  async totals(branchIds: string[], range: DayRange) {
    const where: Prisma.OrderWhereInput = {
      branchId: { in: branchIds },
      status: 'PAID',
      billedAt: { gte: range.start, lt: range.end },
    };
    const [orders, refunds, cancelled] = await Promise.all([
      this.prisma.order.aggregate({
        where,
        _count: true,
        _sum: {
          subtotal: true,
          totalAmount: true,
          taxAmount: true,
          discountAmount: true,
          loyaltyDiscountAmount: true,
          tipAmount: true,
          guestCount: true,
        },
      }),
      this.prisma.refund.aggregate({
        where: {
          order: { branchId: { in: branchIds } },
          createdAt: { gte: range.start, lt: range.end },
        },
        _count: true,
        _sum: { amount: true },
      }),
      this.prisma.order.count({
        where: {
          branchId: { in: branchIds },
          status: 'CANCELLED',
          createdAt: { gte: range.start, lt: range.end },
        },
      }),
    ]);
    const s = orders._sum;
    const collected = num(s.totalAmount);
    return {
      orders: orders._count,
      gross: num(s.subtotal),
      discounts: num(
        Number(s.discountAmount ?? 0) + Number(s.loyaltyDiscountAmount ?? 0),
      ),
      tax: num(s.taxAmount),
      tips: num(s.tipAmount),
      collected,
      refunds: num(refunds._sum.amount),
      refundCount: refunds._count,
      netSales: round2(collected - num(s.tipAmount) - num(refunds._sum.amount)),
      averageTicket: orders._count ? round2(collected / orders._count) : 0,
      guests: s.guestCount ?? 0,
      cancelled,
    };
  }

  async byDay(branchId: string, range: DayRange, timeZone: string) {
    const rows = await this.prisma.$queryRaw<
      { day: string; orders: number; revenue: unknown }[]
    >`
      SELECT to_char("billedAt" AT TIME ZONE 'UTC' AT TIME ZONE ${timeZone}, 'YYYY-MM-DD') AS day,
             count(*)::int AS orders, sum("totalAmount") AS revenue
      FROM orders
      WHERE "branchId" = ${branchId} AND status = 'PAID'
        AND "billedAt" >= ${range.start} AND "billedAt" < ${range.end}
      GROUP BY 1`;
    const found = new Map(rows.map((r) => [r.day, r]));
    return Array.from({ length: range.days }, (_, i) => {
      const day = addDays(range.from, i);
      const row = found.get(day);
      return { day, orders: row?.orders ?? 0, revenue: num(row?.revenue) };
    });
  }

  async byHour(branchId: string, range: DayRange, timeZone: string) {
    const rows = await this.prisma.$queryRaw<
      { dow: number; hour: number; orders: number; revenue: unknown }[]
    >`
      SELECT extract(dow FROM t)::int AS dow, extract(hour FROM t)::int AS hour,
             count(*)::int AS orders, sum(amount) AS revenue
      FROM (
        SELECT "createdAt" AT TIME ZONE 'UTC' AT TIME ZONE ${timeZone} AS t,
               CASE WHEN status = 'PAID' THEN "totalAmount" ELSE 0 END AS amount
        FROM orders
        WHERE "branchId" = ${branchId} AND status <> 'CANCELLED'
          AND "createdAt" >= ${range.start} AND "createdAt" < ${range.end}
      ) o GROUP BY 1, 2 ORDER BY 1, 2`;
    return rows.map((r) => ({ ...r, revenue: num(r.revenue) }));
  }

  async items(branchId: string, range: DayRange, limit = 500) {
    const rows = await this.prisma.$queryRaw<
      {
        id: string;
        name: string;
        category: string;
        quantity: number;
        revenue: unknown;
        costPrice: unknown;
      }[]
    >`
      SELECT mi.id, mi.name, c.name AS category, sum(oi.quantity)::int AS quantity,
             sum(oi."lineTotal") AS revenue, mi."costPrice"
      FROM order_items oi
      JOIN orders o ON o.id = oi."orderId"
      JOIN menu_items mi ON mi.id = oi."menuItemId"
      JOIN menu_categories c ON c.id = mi."categoryId"
      WHERE o."branchId" = ${branchId} AND o.status = 'PAID'
        AND o."billedAt" >= ${range.start} AND o."billedAt" < ${range.end}
      GROUP BY mi.id, c.name
      ORDER BY revenue DESC
      LIMIT ${limit}`;
    return rows.map((r) => ({
      ...r,
      revenue: num(r.revenue),
      costPrice: r.costPrice === null ? null : num(r.costPrice),
    }));
  }

  async sales(branchId: string, from?: string, to?: string) {
    const { range, timeZone } = await this.range(branchId, from, to);
    const paid = {
      branchId,
      status: 'PAID' as const,
      billedAt: { gte: range.start, lt: range.end },
    };
    const [totals, days, items, payments, giftCards, types, taxes, staff] =
      await Promise.all([
        this.totals([branchId], range),
        this.byDay(branchId, range, timeZone),
        this.items(branchId, range),
        this.prisma.payment.groupBy({
          by: ['method'],
          where: { order: paid },
          _sum: { amount: true },
          _count: true,
        }),
        this.prisma.giftCardRedemption.aggregate({
          where: { order: paid },
          _sum: { amount: true },
          _count: true,
        }),
        this.prisma.order.groupBy({
          by: ['type'],
          where: paid,
          _sum: { totalAmount: true },
          _count: true,
        }),
        // Discounts lower the taxable value, so each line is scaled by what the
        // guest actually paid before the tax is backed out of it.
        this.prisma.$queryRaw<{ rate: unknown; sales: unknown }[]>`
        SELECT oi."taxRateSnapshot" AS rate,
               sum(oi."lineTotal" * CASE WHEN o.subtotal > 0
                 THEN (o.subtotal - o."discountAmount" - o."loyaltyDiscountAmount") / o.subtotal ELSE 1 END) AS sales
        FROM order_items oi JOIN orders o ON o.id = oi."orderId"
        WHERE o."branchId" = ${branchId} AND o.status = 'PAID'
          AND o."billedAt" >= ${range.start} AND o."billedAt" < ${range.end}
        GROUP BY 1 ORDER BY 1`,
        this.prisma.$queryRaw<
          { id: string; name: string; orders: number; revenue: unknown }[]
        >`
        SELECT u.id, u.name, count(*)::int AS orders, sum(o."totalAmount") AS revenue
        FROM orders o JOIN users u ON u.id = o."createdById"
        WHERE o."branchId" = ${branchId} AND o.status = 'PAID'
          AND o."billedAt" >= ${range.start} AND o."billedAt" < ${range.end}
        GROUP BY u.id ORDER BY revenue DESC`,
      ]);

    const categories = new Map<string, { quantity: number; revenue: number }>();
    for (const item of items) {
      const c = categories.get(item.category) ?? { quantity: 0, revenue: 0 };
      c.quantity += item.quantity;
      c.revenue = round2(c.revenue + item.revenue);
      categories.set(item.category, c);
    }

    return {
      from: range.from,
      to: range.to,
      totals,
      days,
      items: items.map(({ costPrice: _cost, ...item }) => item),
      categories: [...categories]
        .map(([name, c]) => ({ name, ...c }))
        .sort((a, b) => b.revenue - a.revenue),
      // Gift cards are kept in their own table, not as payment rows.
      payments: [
        ...payments.map((p) => ({
          method: p.method,
          count: p._count,
          amount: num(p._sum.amount),
        })),
        ...(giftCards._count
          ? [
              {
                method: 'GIFT_CARD',
                count: giftCards._count,
                amount: num(giftCards._sum.amount),
              },
            ]
          : []),
      ].sort((a, b) => b.amount - a.amount),
      types: types
        .map((t) => ({
          type: t.type,
          orders: t._count,
          revenue: num(t._sum.totalAmount),
        }))
        .sort((a, b) => b.revenue - a.revenue),
      taxes: taxes.map((t) => {
        const rate = Number(t.rate);
        const sales = num(t.sales);
        const taxable = round2(sales / (1 + rate / 100));
        const tax = round2(sales - taxable);
        const cgst = round2(tax / 2);
        return { rate, sales, taxable, cgst, sgst: round2(tax - cgst), tax };
      }),
      staff: staff.map((s) => ({ ...s, revenue: num(s.revenue) })),
    };
  }

  async exportCsv(branchId: string, type: string, from?: string, to?: string) {
    const report = await this.sales(branchId, from, to);
    const name = `${type}-${report.from}-to-${report.to}.csv`;
    if (type === 'items') {
      return {
        name,
        csv: toCsv(
          ['Item', 'Category', 'Quantity', 'Sales'],
          report.items.map((i) => [i.name, i.category, i.quantity, i.revenue]),
        ),
      };
    }
    if (type === 'tax') {
      return {
        name,
        csv: toCsv(
          [
            'GST rate %',
            'Sales incl. tax',
            'Taxable value',
            'CGST',
            'SGST',
            'Total tax',
          ],
          report.taxes.map((t) => [
            t.rate,
            t.sales,
            t.taxable,
            t.cgst,
            t.sgst,
            t.tax,
          ]),
        ),
      };
    }
    if (type === 'orders') {
      const { range, timeZone } = await this.range(branchId, from, to);
      const orders = await this.prisma.order.findMany({
        where: {
          branchId,
          status: 'PAID',
          billedAt: { gte: range.start, lt: range.end },
        },
        orderBy: { billedAt: 'asc' },
        include: { payments: true, table: true },
      });
      return {
        name,
        csv: toCsv(
          [
            'Bill no.',
            'Billed at',
            'Type',
            'Table',
            'Subtotal',
            'Discount',
            'Tax (incl.)',
            'Tip',
            'Total',
            'Paid by',
          ],
          orders.map((o) => [
            o.orderNumber,
            o.billedAt!.toLocaleString('en-GB', { timeZone }),
            o.type,
            o.table?.number ?? '',
            num(o.subtotal),
            num(Number(o.discountAmount) + Number(o.loyaltyDiscountAmount)),
            num(o.taxAmount),
            num(o.tipAmount),
            num(o.totalAmount),
            [...new Set(o.payments.map((p) => p.method))].join(' + '),
          ]),
        ),
      };
    }
    return {
      name: `days-${report.from}-to-${report.to}.csv`,
      csv: toCsv(
        ['Date', 'Orders', 'Sales'],
        report.days.map((d) => [d.day, d.orders, d.revenue]),
      ),
    };
  }
}

// A cell starting with = + - @ is run as a formula by Excel, and guest and dish
// names are free text — so text cells are neutralised, numbers are left alone.
export function toCsv(header: string[], rows: (string | number)[][]): string {
  const cell = (v: string | number) => {
    if (typeof v === 'number') return String(v);
    const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
    return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return `\ufeff${[header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`;
}
