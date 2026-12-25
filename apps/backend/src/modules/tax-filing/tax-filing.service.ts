import { BadRequestException, Injectable } from '@nestjs/common';
import { round2 } from '../../common/money';
import { BranchContextService } from '../../common/services/branch-context.service';
import { addDays, dayRange, type DayRange } from '../../common/time';
import { PrismaService } from '../../prisma/prisma.service';
import { toCsv } from '../reports/reports.service';
import { tallyXml, voucherLines, type DaySales } from './tally';

const LEDGERS: Record<string, string> = {
  CASH: 'Cash',
  UPI: 'UPI Receipts',
  CARD: 'Card Receipts',
  WALLET: 'Wallet Receipts',
  BANK_TRANSFER: 'Bank',
  HOUSE_ACCOUNT: 'House Accounts',
};
const SAC = '996331'; // restaurant services

@Injectable()
export class TaxFilingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly context: BranchContextService,
  ) {}

  private async period(branchId: string, month: string) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))
      throw new BadRequestException('Choose a month');
    const timeZone = await this.context.timeZone(branchId);
    const first = `${month}-01`;
    const next = addDays(first, 31).slice(0, 7);
    return {
      timeZone,
      range: dayRange(timeZone, first, addDays(`${next}-01`, -1)),
    };
  }

  /**
   * Every sold line at the price the guest really paid: bill discounts are
   * spread over the lines, and refunds given on those bills taken off.
   */
  private lines(branchId: string, range: DayRange, timeZone: string) {
    return this.prisma.$queryRaw<
      { orderId: string; day: string; rate: unknown; sales: unknown }[]
    >`
      SELECT o.id AS "orderId",
             to_char(o."billedAt" AT TIME ZONE 'UTC' AT TIME ZONE ${timeZone}, 'YYYY-MM-DD') AS day,
             oi."taxRateSnapshot" AS rate,
             sum(oi."lineTotal"
               * CASE WHEN o.subtotal > 0 THEN (o.subtotal - o."discountAmount" - o."loyaltyDiscountAmount") / o.subtotal ELSE 1 END
               * CASE WHEN o."totalAmount" - o."tipAmount" > 0
                   THEN greatest(0, 1 - coalesce(r.amount, 0) / (o."totalAmount" - o."tipAmount")) ELSE 1 END) AS sales
      FROM orders o
      JOIN order_items oi ON oi."orderId" = o.id
      LEFT JOIN (SELECT "orderId", sum(amount) AS amount FROM refunds GROUP BY 1) r ON r."orderId" = o.id
      WHERE o."branchId" = ${branchId} AND o.status = 'PAID'
        AND o."billedAt" >= ${range.start} AND o."billedAt" < ${range.end}
      GROUP BY 1, 2, 3`;
  }

  private split(sales: number, rate: number) {
    const taxable = round2(sales / (1 + rate / 100));
    const tax = round2(sales - taxable);
    const cgst = round2(tax / 2);
    return { rate, taxable, cgst, sgst: round2(tax - cgst), tax };
  }

  async month(branchId: string, month: string) {
    const { timeZone, range } = await this.period(branchId, month);
    const [branch, lines, business, bills, refunds] = await Promise.all([
      this.prisma.branch.findUniqueOrThrow({
        where: { id: branchId },
        select: {
          name: true,
          gstNumber: true,
          restaurant: { select: { name: true, legalName: true } },
        },
      }),
      this.lines(branchId, range, timeZone),
      // A bill charged to a company with a GSTIN is a B2B invoice.
      this.prisma.houseAccountEntry.findMany({
        where: {
          type: 'CHARGE',
          account: { branchId, gstin: { not: null } },
          order: {
            status: 'PAID',
            billedAt: { gte: range.start, lt: range.end },
          },
        },
        select: {
          orderId: true,
          account: { select: { name: true, gstin: true } },
          order: { select: { orderNumber: true, billedAt: true } },
        },
      }),
      this.prisma.order.findMany({
        where: {
          branchId,
          createdAt: { gte: range.start, lt: range.end },
          status: { in: ['PAID', 'CANCELLED'] },
        },
        select: { orderNumber: true, status: true },
        orderBy: { orderNumber: 'asc' },
      }),
      this.prisma.refund.aggregate({
        where: {
          order: {
            branchId,
            status: 'PAID',
            billedAt: { gte: range.start, lt: range.end },
          },
        },
        _sum: { amount: true },
        _count: true,
      }),
    ]);

    const companies = new Map(business.map((b) => [b.orderId, b]));
    const consumer = new Map<number, number>();
    const invoices = new Map<string, Map<number, number>>();
    for (const line of lines) {
      const rate = Number(line.rate);
      const sales = Number(line.sales);
      if (companies.has(line.orderId)) {
        const rates = invoices.get(line.orderId) ?? new Map<number, number>();
        rates.set(rate, (rates.get(rate) ?? 0) + sales);
        invoices.set(line.orderId, rates);
      } else consumer.set(rate, (consumer.get(rate) ?? 0) + sales);
    }
    const b2c = [...consumer]
      .map(([rate, sales]) => this.split(round2(sales), rate))
      .sort((a, b) => a.rate - b.rate);
    const b2b = [...invoices]
      .flatMap(([orderId, rates]) => {
        const { account, order } = companies.get(orderId)!;
        return [...rates].map(([rate, sales]) => ({
          gstin: account.gstin!,
          name: account.name,
          invoice: order!.orderNumber,
          date: order!.billedAt,
          ...this.split(round2(sales), rate),
        }));
      })
      .sort((a, b) => a.invoice.localeCompare(b.invoice));
    const total = (key: 'taxable' | 'cgst' | 'sgst' | 'tax') =>
      round2([...b2c, ...b2b].reduce((sum, r) => sum + r[key], 0));
    return {
      month,
      gstin: branch.gstNumber,
      outlet: `${branch.restaurant.legalName ?? branch.restaurant.name}, ${branch.name}`,
      b2c,
      b2b,
      totals: {
        taxable: total('taxable'),
        cgst: total('cgst'),
        sgst: total('sgst'),
        tax: total('tax'),
      },
      sac: SAC,
      documents: {
        first: bills[0]?.orderNumber ?? null,
        last: bills.at(-1)?.orderNumber ?? null,
        issued: bills.length,
        cancelled: bills.filter((b) => b.status === 'CANCELLED').length,
      },
      refunds: {
        count: refunds._count,
        amount: round2(Number(refunds._sum.amount ?? 0)),
      },
    };
  }

  async days(branchId: string, month: string): Promise<DaySales[]> {
    const { timeZone, range } = await this.period(branchId, month);
    const paid = {
      branchId,
      status: 'PAID' as const,
      billedAt: { gte: range.start, lt: range.end },
    };
    const [lines, received] = await Promise.all([
      this.lines(branchId, range, timeZone),
      this.prisma.$queryRaw<{ day: string; method: string; amount: unknown }[]>`
        SELECT to_char(o."billedAt" AT TIME ZONE 'UTC' AT TIME ZONE ${timeZone}, 'YYYY-MM-DD') AS day,
               m.method, sum(m.amount) AS amount
        FROM orders o JOIN (
          SELECT "orderId", method::text AS method, amount FROM payments
          UNION ALL SELECT "orderId", 'GIFT_CARD', amount FROM gift_card_redemptions
          UNION ALL SELECT "orderId", method::text, -amount FROM refunds
        ) m ON m."orderId" = o.id
        WHERE o."branchId" = ${branchId} AND o.status = 'PAID'
          AND o."billedAt" >= ${range.start} AND o."billedAt" < ${range.end}
        GROUP BY 1, 2 ORDER BY 1, 2`,
    ]);
    const tips = await this.prisma.$queryRaw<
      { day: string; bills: number; tips: unknown }[]
    >`
      SELECT to_char("billedAt" AT TIME ZONE 'UTC' AT TIME ZONE ${timeZone}, 'YYYY-MM-DD') AS day,
             count(*)::int AS bills, sum("tipAmount") AS tips
      FROM orders WHERE "branchId" = ${paid.branchId} AND status = 'PAID'
        AND "billedAt" >= ${range.start} AND "billedAt" < ${range.end}
      GROUP BY 1 ORDER BY 1`;
    return tips.map(({ day, bills, tips: tip }) => {
      const rates = new Map<number, number>();
      for (const l of lines)
        if (l.day === day)
          rates.set(
            Number(l.rate),
            (rates.get(Number(l.rate)) ?? 0) + Number(l.sales),
          );
      const parts = [...rates]
        .map(([rate, sales]) => this.split(round2(sales), rate))
        .sort((a, b) => a.rate - b.rate);
      return {
        day,
        bills,
        received: received
          .filter((r) => r.day === day)
          .map((r) => ({
            ledger: LEDGERS[r.method] ?? 'Gift Cards and Store Credit',
            amount: round2(Number(r.amount)),
          })),
        taxable: parts.map((p) => ({ rate: p.rate, amount: p.taxable })),
        cgst: round2(parts.reduce((sum, p) => sum + p.cgst, 0)),
        sgst: round2(parts.reduce((sum, p) => sum + p.sgst, 0)),
        tips: round2(Number(tip)),
      };
    });
  }

  async tally(branchId: string, month: string) {
    const branch = await this.prisma.branch.findUniqueOrThrow({
      where: { id: branchId },
      select: { restaurant: { select: { name: true, legalName: true } } },
    });
    const days = await this.days(branchId, month);
    return {
      xml: tallyXml(
        branch.restaurant.legalName ?? branch.restaurant.name,
        days,
      ),
      ledgers: [
        ...new Set(days.flatMap((d) => voucherLines(d).map((l) => l.ledger))),
      ].sort(),
      vouchers: days.length,
    };
  }

  async csv(branchId: string, month: string) {
    const report = await this.month(branchId, month);
    return toCsv(
      [
        'Section',
        'GSTIN',
        'Name',
        'Bill',
        'GST rate',
        'SAC',
        'Taxable value',
        'CGST',
        'SGST',
        'Total tax',
      ],
      [
        ...report.b2b.map((r) => [
          'B2B',
          r.gstin,
          r.name,
          r.invoice,
          r.rate,
          SAC,
          r.taxable,
          r.cgst,
          r.sgst,
          r.tax,
        ]),
        ...report.b2c.map((r) => [
          'B2C',
          '',
          'Walk-in guests',
          '',
          r.rate,
          SAC,
          r.taxable,
          r.cgst,
          r.sgst,
          r.tax,
        ]),
        [
          'Total',
          '',
          '',
          '',
          '',
          SAC,
          report.totals.taxable,
          report.totals.cgst,
          report.totals.sgst,
          report.totals.tax,
        ],
        [
          'Bills issued',
          '',
          `${report.documents.first ?? ''} to ${report.documents.last ?? ''}`,
          '',
          '',
          '',
          report.documents.issued,
          '',
          '',
          '',
        ],
        [
          'Bills cancelled',
          '',
          '',
          '',
          '',
          '',
          report.documents.cancelled,
          '',
          '',
          '',
        ],
      ],
    );
  }
}
