import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { StockMovementType } from '@prisma/client';
import type { StockCountLinesDto } from '@nodedr-restaurant/types';
import { round2, round3 } from '../../common/money';
import { PrismaService } from '../../prisma/prisma.service';
import { StockService } from '../inventory/stock.service';

const value = (difference: number, unitCost: number) =>
  round2(difference * unitCost);

@Injectable()
export class StockCountsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stock: StockService,
  ) {}

  async list(branchId: string) {
    const counts = await this.prisma.stockCount.findMany({
      where: { branchId },
      orderBy: { createdAt: 'desc' },
      take: 60,
      include: {
        startedBy: { select: { name: true } },
        lines: { select: { counted: true } },
      },
    });
    return counts.map(({ lines, ...c }) => ({
      ...c,
      varianceValue: c.varianceValue === null ? null : Number(c.varianceValue),
      items: lines.length,
      counted: lines.filter((l) => l.counted !== null).length,
    }));
  }

  async start(branchId: string, userId: string) {
    const open = await this.prisma.stockCount.findFirst({
      where: { branchId, completedAt: null },
    });
    if (open) return { id: open.id };
    const ingredients = await this.prisma.ingredient.findMany({
      where: { branchId, isActive: true },
      select: { id: true },
    });
    if (ingredients.length === 0)
      throw new BadRequestException('Add your ingredients first');
    const count = await this.prisma.stockCount.create({
      data: {
        branchId,
        startedById: userId,
        lines: { create: ingredients.map((i) => ({ ingredientId: i.id })) },
      },
    });
    return { id: count.id };
  }

  async get(branchId: string, id: string) {
    const count = await this.prisma.stockCount.findFirst({
      where: { id, branchId },
      include: {
        startedBy: { select: { name: true } },
        lines: {
          include: { ingredient: { select: { name: true, unit: true } } },
          orderBy: { ingredient: { name: 'asc' } },
        },
      },
    });
    if (!count) throw new NotFoundException('Stock count not found');
    const number = (v: unknown) => (v === null ? null : Number(v));
    return {
      id: count.id,
      createdAt: count.createdAt,
      completedAt: count.completedAt,
      startedBy: count.startedBy.name,
      varianceValue: number(count.varianceValue),
      // While counting, the expected figure stays out of sight: people count
      // what they see, not what the screen says.
      lines: count.lines.map((l) => ({
        ingredientId: l.ingredientId,
        name: l.ingredient.name,
        unit: l.ingredient.unit,
        counted: number(l.counted),
        expected: number(l.expected),
        received: number(l.received),
        used: number(l.used),
        wasted: number(l.wasted),
        difference:
          l.counted === null || l.expected === null
            ? null
            : round3(Number(l.counted) - Number(l.expected)),
        value:
          l.counted === null || l.expected === null
            ? null
            : value(
                Number(l.counted) - Number(l.expected),
                Number(l.unitCost ?? 0),
              ),
      })),
    };
  }

  private async openCount(branchId: string, id: string) {
    const count = await this.prisma.stockCount.findFirst({
      where: { id, branchId },
    });
    if (!count) throw new NotFoundException('Stock count not found');
    if (count.completedAt)
      throw new BadRequestException('This count is already finished');
    return count;
  }

  async saveLines(branchId: string, id: string, dto: StockCountLinesDto) {
    await this.openCount(branchId, id);
    await this.prisma.$transaction(
      dto.lines.map((l) =>
        this.prisma.stockCountLine.updateMany({
          where: { countId: id, ingredientId: l.ingredientId },
          data: { counted: l.counted },
        }),
      ),
    );
    return { ok: true };
  }

  async discard(branchId: string, id: string) {
    await this.openCount(branchId, id);
    await this.prisma.stockCount.delete({ where: { id } });
    return { ok: true };
  }

  async finish(branchId: string, id: string, userId: string) {
    await this.openCount(branchId, id);
    const previous = await this.prisma.stockCount.findFirst({
      where: { branchId, completedAt: { not: null } },
      orderBy: { completedAt: 'desc' },
      select: { completedAt: true },
    });
    await this.prisma.$transaction(
      async (tx) => {
        const lines = await tx.stockCountLine.findMany({
          where: { countId: id, counted: { not: null } },
          orderBy: { ingredientId: 'asc' }, // one lock order for everyone
        });
        if (lines.length === 0)
          throw new BadRequestException('Count at least one ingredient');
        const claimed = await tx.stockCount.updateMany({
          where: { id, completedAt: null },
          data: { completedAt: new Date() },
        });
        if (claimed.count === 0)
          throw new BadRequestException('This count is already finished');

        const moved = await tx.stockMovement.groupBy({
          by: ['ingredientId', 'type'],
          where: {
            branchId,
            ...(previous?.completedAt
              ? { createdAt: { gt: previous.completedAt } }
              : {}),
          },
          _sum: { quantity: true },
        });
        const movement = (
          ingredientId: string,
          ...types: StockMovementType[]
        ) =>
          round3(
            moved
              .filter(
                (m) =>
                  m.ingredientId === ingredientId && types.includes(m.type),
              )
              .reduce((sum, m) => sum + Number(m._sum.quantity ?? 0), 0),
          );

        let variance = 0;
        for (const line of lines) {
          const { ingredientId } = line;
          await tx.$queryRaw`SELECT id FROM ingredients WHERE id = ${ingredientId} FOR UPDATE`;
          const ingredient = await tx.ingredient.findUniqueOrThrow({
            where: { id: ingredientId },
          });
          const expected = Number(ingredient.currentStock);
          const counted = Number(line.counted);
          const unitCost = Number(ingredient.costPerUnit);
          const difference = round3(counted - expected);
          variance = round2(variance + value(difference, unitCost));

          if (difference < 0) {
            await this.stock.consumeStock(
              tx,
              branchId,
              ingredientId,
              -difference,
              {
                type: 'ADJUSTMENT',
                note: 'Stock count',
                userId,
                allowNegative: true,
              },
            );
          } else if (difference > 0) {
            const batches = await tx.stockBatch.aggregate({
              where: { branchId, ingredientId },
              _sum: { quantityRemaining: true },
            });
            const missing = round3(
              counted - Number(batches._sum.quantityRemaining ?? 0),
            );
            const batch =
              missing > 0
                ? await tx.stockBatch.create({
                    data: {
                      branchId,
                      ingredientId,
                      batchNumber: 'COUNT',
                      quantityReceived: missing,
                      quantityRemaining: missing,
                      unitCost,
                    },
                  })
                : null;
            await tx.stockMovement.create({
              data: {
                branchId,
                ingredientId,
                batchId: batch?.id,
                type: 'ADJUSTMENT',
                quantity: difference,
                note: 'Stock count',
                createdById: userId,
              },
            });
            await tx.ingredient.update({
              where: { id: ingredientId },
              data: { currentStock: counted },
            });
          }
          await tx.stockCountLine.update({
            where: { id: line.id },
            data: {
              expected,
              unitCost,
              received: movement(ingredientId, 'RECEIPT', 'TRANSFER_IN'),
              used: -movement(ingredientId, 'CONSUMPTION', 'TRANSFER_OUT'),
              wasted: -movement(ingredientId, 'WASTE'),
            },
          });
        }
        await tx.stockCount.update({
          where: { id },
          data: { varianceValue: variance },
        });
      },
      { timeout: 60_000 },
    );
    return this.get(branchId, id);
  }
}
