import { Injectable, NotFoundException } from '@nestjs/common';
import type { ExpenseDto } from '@nodedr-restaurant/types';
import { AuditService } from '../../audit/audit.service';
import { round2 } from '../../common/money';
import { startOfDay } from '../../common/time';
import { PrismaService } from '../../prisma/prisma.service';
import { ReportsService } from '../reports/reports.service';

@Injectable()
export class ExpensesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reports: ReportsService,
    private readonly audit: AuditService,
  ) {}

  async overview(branchId: string, from?: string, to?: string) {
    const { range } = await this.reports.range(branchId, from, to);
    const [expenses, totals, items] = await Promise.all([
      this.prisma.expense.findMany({
        where: { branchId, spentAt: { gte: range.start, lt: range.end } },
        orderBy: { spentAt: 'desc' },
        include: { createdBy: { select: { name: true } } },
      }),
      this.reports.totals([branchId], range),
      this.reports.items(branchId, range, 5000),
    ]);

    const byCategory = new Map<string, number>();
    for (const e of expenses) {
      byCategory.set(
        e.category,
        round2((byCategory.get(e.category) ?? 0) + Number(e.amount)),
      );
    }
    const spent = round2(
      expenses.reduce((sum, e) => sum + Number(e.amount), 0),
    );
    const costed = items.filter((i) => i.costPrice !== null);
    const foodCost = round2(
      costed.reduce((sum, i) => sum + i.quantity * i.costPrice!, 0),
    );
    const sales = round2(totals.netSales - totals.tax);

    return {
      from: range.from,
      to: range.to,
      expenses,
      categories: [...byCategory]
        .map(([name, amount]) => ({ name, amount }))
        .sort((a, b) => b.amount - a.amount),
      profit: {
        sales,
        foodCost,
        // Dishes sold without a cost would silently overstate profit, so the
        // page shows how much of the sales the food cost actually covers.
        itemsWithoutCost: items.length - costed.length,
        expenses: spent,
        net: round2(sales - foodCost - spent),
      },
    };
  }

  async create(branchId: string, userId: string, dto: ExpenseDto) {
    const { timeZone } = await this.reports.range(branchId);
    return this.prisma.expense.create({
      data: {
        branchId,
        createdById: userId,
        category: dto.category,
        vendor: dto.vendor || null,
        amount: dto.amount,
        paymentMethod: dto.paymentMethod,
        note: dto.note || null,
        spentAt: dto.spentAt
          ? startOfDay(dto.spentAt.slice(0, 10), timeZone)
          : new Date(),
      },
    });
  }

  async remove(branchId: string, userId: string, id: string) {
    const expense = await this.prisma.expense.findFirst({
      where: { id, branchId },
    });
    if (!expense) throw new NotFoundException('Expense not found');
    await this.prisma.expense.delete({ where: { id } });
    await this.audit.record({
      userId,
      action: 'expense.deleted',
      entity: 'Expense',
      entityId: id,
      metadata: { category: expense.category, amount: Number(expense.amount) },
    });
    return { ok: true };
  }
}
