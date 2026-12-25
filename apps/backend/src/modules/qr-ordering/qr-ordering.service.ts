import { Injectable } from '@nestjs/common';
import type { ServiceRequestType } from '@prisma/client';
import type { PublicOrderDto } from '@nodedr-restaurant/types';
import { round2 } from '../../common/money';
import { EntitlementService } from '../../common/services/entitlement.service';
import { NotificationsService } from '../../notifications/notifications.service';
import { PrismaService } from '../../prisma/prisma.service';
import { RealtimeGateway } from '../../realtime/realtime.gateway';
import { OrdersService } from '../orders/orders.service';
import { PublicMenuService } from '../public/public-menu.service';

const REQUEST_LABELS: Record<ServiceRequestType, string> = {
  WAITER: 'is calling a waiter',
  WATER: 'asked for water',
  BILL: 'asked for the bill',
  CLEANING: 'asked for the table to be cleaned',
};

@Injectable()
export class QrOrderingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly menu: PublicMenuService,
    private readonly orders: OrdersService,
    private readonly entitlement: EntitlementService,
    private readonly realtime: RealtimeGateway,
    private readonly notifications: NotificationsService,
  ) {}

  private async table(qrToken: string) {
    const table = await this.menu.resolveTable(qrToken);
    await this.entitlement.assertFeature(
      table.floor.branch.restaurantId,
      'qr_ordering',
    );
    return table;
  }

  async order(qrToken: string, dto: PublicOrderDto) {
    const { items, guestName } = dto;
    const table = await this.table(qrToken);
    if (dto.tableSessionToken) {
      this.menu.verifyTableSessionToken(
        dto.tableSessionToken,
        table.floor.branchId,
        table.id,
      );
    }
    await this.entitlement.assertActiveSubscription(
      table.floor.branch.restaurantId,
    );
    const branchId = table.floor.branchId;
    await this.menu.priceOrder(
      branchId,
      table.floor.branch.restaurant.timezone || 'Asia/Kolkata',
      items,
    );

    const open = await this.prisma.order.findFirst({
      where: { branchId, tableId: table.id, status: 'OPEN' },
    });
    if (open)
      return this.receipt(await this.orders.addItems(branchId, open.id, items));

    const createdById =
      table.assignedWaiterId ?? (await this.menu.houseUserId(branchId));

    return this.receipt(
      await this.orders.createOrder(branchId, createdById, {
        type: 'QR_ORDER',
        tableId: table.id,
        guestName,
        items,
      }),
    );
  }

  // The staff-side order carries costs, staff ids and guest data. A phone at
  // the table only needs its own order number.
  private receipt(order: { orderNumber: string }) {
    return { orderNumber: order.orderNumber };
  }

  async status(qrToken: string) {
    const table = await this.table(qrToken);
    const [orders, requests] = await Promise.all([
      this.prisma.order.findMany({
        where: {
          tableId: table.id,
          status: { in: ['OPEN', 'PARTIALLY_PAID'] },
        },
        orderBy: { createdAt: 'asc' },
        select: {
          orderNumber: true,
          totalAmount: true,
          items: {
            select: {
              nameSnapshot: true,
              quantity: true,
              lineTotal: true,
              kotItems: {
                select: { status: true },
                orderBy: { id: 'desc' },
                take: 1,
              },
            },
          },
        },
      }),
      this.prisma.serviceRequest.findMany({
        where: { tableId: table.id, resolvedAt: null },
        select: { type: true },
      }),
    ]);
    return {
      total: round2(orders.reduce((s, o) => s + Number(o.totalAmount), 0)),
      orderNumbers: orders.map((o) => o.orderNumber),
      items: orders.flatMap((o) =>
        o.items.map((i) => ({
          name: i.nameSnapshot,
          quantity: i.quantity,
          lineTotal: Number(i.lineTotal),
          status: i.kotItems[0]?.status ?? 'NEW',
        })),
      ),
      openRequests: requests.map((r) => r.type),
    };
  }

  async request(qrToken: string, type: ServiceRequestType) {
    const table = await this.table(qrToken);
    const branchId = table.floor.branchId;
    // Pressing the button five times is one request, not five alerts.
    const open = await this.prisma.serviceRequest.findFirst({
      where: { tableId: table.id, type, resolvedAt: null },
    });
    if (open) return { ok: true };

    await this.prisma.serviceRequest.create({
      data: { branchId, tableId: table.id, type },
    });
    this.realtime.emitToBranch(branchId, 'service.requested', {
      tableId: table.id,
      type,
    });
    const payload = {
      type: 'service.requested',
      title: table.name ?? `Table ${table.number}`,
      body: `${table.name ?? `Table ${table.number}`} ${REQUEST_LABELS[type]}`,
      entity: 'Table',
      entityId: table.id,
    };
    if (table.assignedWaiterId) {
      await this.notifications.notifyUser(
        table.assignedWaiterId,
        branchId,
        payload,
      );
    } else {
      await this.notifications.notifyByPermission(
        branchId,
        'tables.manage',
        payload,
      );
    }
    return { ok: true };
  }

  openRequests(branchId: string) {
    return this.prisma.serviceRequest.findMany({
      where: { branchId, resolvedAt: null },
      orderBy: { createdAt: 'asc' },
      include: { table: { select: { id: true, number: true, name: true } } },
    });
  }

  async resolve(branchId: string, id: string) {
    const { count } = await this.prisma.serviceRequest.updateMany({
      where: { id, branchId, resolvedAt: null },
      data: { resolvedAt: new Date() },
    });
    if (count > 0)
      this.realtime.emitToBranch(branchId, 'service.resolved', { id });
    return { ok: true };
  }
}
