import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma, StockTransferLine } from '@prisma/client';
import type {
  TransferDto,
  TransferQuantitiesDto,
} from '@nodedr-restaurant/types';
import { round2, round3, round4 } from '../../common/money';
import { NotificationsService } from '../../notifications/notifications.service';
import { PrismaService } from '../../prisma/prisma.service';
import { RealtimeGateway } from '../../realtime/realtime.gateway';
import { StockService } from '../inventory/stock.service';

type Tx = Prisma.TransactionClient;
const TX = { timeout: 30_000 };

@Injectable()
export class StockTransfersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stock: StockService,
    private readonly notifications: NotificationsService,
    private readonly realtime: RealtimeGateway,
  ) {}

  async overview(restaurantId: string, branchId: string) {
    const [outlets, transfers] = await Promise.all([
      this.prisma.branch.findMany({
        where: { restaurantId, isActive: true, id: { not: branchId } },
        orderBy: { name: 'asc' },
        select: { id: true, name: true },
      }),
      this.prisma.stockTransfer.findMany({
        where: { OR: [{ fromBranchId: branchId }, { toBranchId: branchId }] },
        orderBy: { createdAt: 'desc' },
        take: 100,
        include: {
          lines: { orderBy: { name: 'asc' } },
          fromBranch: { select: { id: true, name: true } },
          toBranch: { select: { id: true, name: true } },
          createdBy: { select: { name: true } },
        },
      }),
    ]);
    const number = (v: unknown) => (v === null ? null : Number(v));
    return {
      outlets,
      transfers: transfers.map((t) => ({
        id: t.id,
        status: t.status,
        outgoing: t.fromBranchId === branchId,
        from: t.fromBranch,
        to: t.toBranch,
        note: t.note,
        createdBy: t.createdBy.name,
        createdAt: t.createdAt,
        sentAt: t.sentAt,
        receivedAt: t.receivedAt,
        lines: t.lines.map((l) => ({
          id: l.id,
          name: l.name,
          unit: l.unit,
          requested: Number(l.requested),
          sent: number(l.sent),
          received: number(l.received),
        })),
        value: round2(
          t.lines.reduce(
            (sum, l) => sum + Number(l.sent ?? 0) * Number(l.unitCost ?? 0),
            0,
          ),
        ),
      })),
    };
  }

  /** What another outlet of the same restaurant keeps, to choose from when asking. */
  async stockOf(restaurantId: string, otherBranchId: string) {
    await this.sibling(restaurantId, otherBranchId);
    const ingredients = await this.prisma.ingredient.findMany({
      where: { branchId: otherBranchId, isActive: true },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, unit: true, currentStock: true },
    });
    return ingredients.map((i) => ({
      ...i,
      currentStock: Number(i.currentStock),
    }));
  }

  private async sibling(restaurantId: string, id: string) {
    const branch = await this.prisma.branch.findFirst({
      where: { id, restaurantId, isActive: true },
      select: { id: true, name: true },
    });
    if (!branch) throw new BadRequestException('Outlet not found');
    return branch;
  }

  async create(
    restaurantId: string,
    branchId: string,
    userId: string,
    dto: TransferDto,
  ) {
    const other = await this.sibling(restaurantId, dto.otherBranchId);
    if (other.id === branchId)
      throw new BadRequestException('Choose a different outlet');
    const asking = dto.direction === 'ASK';
    const fromBranchId = asking ? other.id : branchId;
    const ingredients = await this.prisma.ingredient.findMany({
      where: {
        id: { in: dto.lines.map((l) => l.ingredientId) },
        branchId: fromBranchId,
      },
    });
    const byId = new Map(ingredients.map((i) => [i.id, i]));
    if (
      byId.size !== dto.lines.length ||
      dto.lines.some((l) => !byId.has(l.ingredientId))
    )
      throw new BadRequestException('Check the ingredients and try again');

    const transfer = await this.prisma.$transaction(async (tx) => {
      const created = await tx.stockTransfer.create({
        data: {
          fromBranchId,
          toBranchId: asking ? branchId : other.id,
          note: dto.note,
          createdById: userId,
          lines: {
            create: dto.lines.map((l) => ({
              name: byId.get(l.ingredientId)!.name,
              unit: byId.get(l.ingredientId)!.unit,
              requested: round3(l.quantity),
            })),
          },
        },
        include: { lines: true },
      });
      if (!asking) await this.dispatch(tx, created, userId, new Map());
      return created;
    }, TX);
    await this.tell(
      other.id,
      asking ? 'Stock requested' : 'Stock is on its way',
      `${dto.lines.length} ${dto.lines.length === 1 ? 'item' : 'items'}, ${asking ? 'waiting for you to send' : 'check it in when it arrives'}`,
      transfer.id,
    );
    return { id: transfer.id };
  }

  async send(
    branchId: string,
    id: string,
    userId: string,
    dto: TransferQuantitiesDto,
  ) {
    const transfer = await this.prisma.$transaction(async (tx) => {
      const found = await tx.stockTransfer.findFirst({
        where: { id, fromBranchId: branchId },
        include: { lines: true },
      });
      if (!found) throw new NotFoundException('Transfer not found');
      await this.dispatch(
        tx,
        found,
        userId,
        new Map(dto.lines.map((l) => [l.id, l.quantity])),
      );
      return found;
    }, TX);
    await this.tell(
      transfer.toBranchId,
      'Stock is on its way',
      'Check it in when it arrives',
      id,
    );
    return { ok: true };
  }

  private async dispatch(
    tx: Tx,
    transfer: { id: string; fromBranchId: string; lines: StockTransferLine[] },
    userId: string,
    quantities: Map<string, number>,
  ) {
    const claimed = await tx.stockTransfer.updateMany({
      where: { id: transfer.id, status: 'REQUESTED' },
      data: { status: 'SENT', sentAt: new Date() },
    });
    if (claimed.count === 0)
      throw new BadRequestException('This transfer has already been answered');
    let any = false;
    for (const line of transfer.lines) {
      const sent = round3(quantities.get(line.id) ?? Number(line.requested));
      let unitCost = 0;
      if (sent > 0) {
        any = true;
        const ingredient = await tx.ingredient.findFirst({
          where: {
            branchId: transfer.fromBranchId,
            name: { equals: line.name, mode: 'insensitive' },
          },
        });
        if (!ingredient)
          throw new BadRequestException(`${line.name} is not in your stock`);
        const portions = await this.stock.consumeStock(
          tx,
          transfer.fromBranchId,
          ingredient.id,
          sent,
          { type: 'TRANSFER_OUT', note: 'Sent to another outlet', userId },
        );
        unitCost =
          portions.reduce((sum, p) => sum + p.quantity * p.unitCost, 0) / sent;
      }
      await tx.stockTransferLine.update({
        where: { id: line.id },
        data: { sent, unitCost: round4(unitCost) },
      });
    }
    if (!any) throw new BadRequestException('Send at least one item');
  }

  async receive(
    branchId: string,
    id: string,
    userId: string,
    dto: TransferQuantitiesDto,
  ) {
    const counted = new Map(dto.lines.map((l) => [l.id, l.quantity]));
    const { transfer, short } = await this.prisma.$transaction(async (tx) => {
      const found = await tx.stockTransfer.findFirst({
        where: { id, toBranchId: branchId },
        include: { lines: true },
      });
      if (!found) throw new NotFoundException('Transfer not found');
      const claimed = await tx.stockTransfer.updateMany({
        where: { id, status: 'SENT' },
        data: { status: 'RECEIVED', receivedAt: new Date() },
      });
      if (claimed.count === 0)
        throw new BadRequestException('This transfer is not on its way');
      let missing = 0;
      for (const line of found.lines) {
        const sent = Number(line.sent ?? 0);
        const received = round3(counted.get(line.id) ?? sent);
        if (received > sent)
          throw new BadRequestException(
            `Only ${sent} of ${line.name} was sent`,
          );
        if (received < sent) missing++;
        await tx.stockTransferLine.update({
          where: { id: line.id },
          data: { received },
        });
        if (received > 0)
          await this.checkIn(tx, branchId, userId, line, received);
      }
      return { transfer: found, short: missing };
    }, TX);
    await this.tell(
      transfer.fromBranchId,
      short ? 'A delivery arrived short' : 'Your stock arrived',
      short
        ? `${short} ${short === 1 ? 'item was' : 'items were'} less than you sent`
        : 'Everything was checked in',
      id,
    );
    return { ok: true };
  }

  private async checkIn(
    tx: Tx,
    branchId: string,
    userId: string,
    line: StockTransferLine,
    received: number,
  ) {
    const unitCost = Number(line.unitCost ?? 0);
    const known = await tx.ingredient.findFirst({
      where: { branchId, name: { equals: line.name, mode: 'insensitive' } },
    });
    if (known && known.unit !== line.unit)
      throw new BadRequestException(
        `${line.name} is kept in ${known.unit.toLowerCase()} here but was sent in ${line.unit.toLowerCase()}`,
      );
    const ingredient =
      known ??
      (await tx.ingredient.create({
        data: { branchId, name: line.name, unit: line.unit },
      }));
    await tx.$queryRaw`SELECT id FROM ingredients WHERE id = ${ingredient.id} FOR UPDATE`;
    const fresh = await tx.ingredient.findUniqueOrThrow({
      where: { id: ingredient.id },
    });
    const have = Number(fresh.currentStock);
    const base = Math.max(0, have);
    const batch = await tx.stockBatch.create({
      data: {
        branchId,
        ingredientId: ingredient.id,
        batchNumber: `TRF-${line.transferId.slice(-6).toUpperCase()}`,
        quantityReceived: received,
        quantityRemaining: received,
        unitCost,
      },
    });
    await tx.stockMovement.create({
      data: {
        branchId,
        ingredientId: ingredient.id,
        batchId: batch.id,
        type: 'TRANSFER_IN',
        quantity: received,
        note: 'Received from another outlet',
        createdById: userId,
      },
    });
    await tx.ingredient.update({
      where: { id: ingredient.id },
      data: {
        currentStock: round3(have + received),
        costPerUnit: round4(
          (base * Number(fresh.costPerUnit) + received * unitCost) /
            (base + received),
        ),
      },
    });
  }

  async cancel(branchId: string, id: string) {
    const { count } = await this.prisma.stockTransfer.updateMany({
      where: {
        id,
        status: 'REQUESTED',
        OR: [{ fromBranchId: branchId }, { toBranchId: branchId }],
      },
      data: { status: 'CANCELLED' },
    });
    if (count === 0)
      throw new BadRequestException(
        'Only a request that has not been sent can be cancelled',
      );
    return { ok: true };
  }

  private async tell(
    branchId: string,
    title: string,
    body: string,
    entityId: string,
  ) {
    this.realtime.emitToBranch(branchId, 'data.changed', {
      key: 'stock-transfers',
    });
    await this.notifications.notifyByPermission(branchId, 'inventory.manage', {
      type: 'stock-transfer',
      title,
      body,
      entity: 'StockTransfer',
      entityId,
    });
  }
}
