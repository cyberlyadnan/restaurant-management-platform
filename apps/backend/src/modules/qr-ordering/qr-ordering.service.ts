import { randomBytes } from 'node:crypto';
import { BadRequestException, Injectable } from '@nestjs/common';
import type { ServiceRequestType } from '@prisma/client';
import type {
  GuestPaymentIntentDto,
  GuestTableFeedbackDto,
  PublicOrderDto,
} from '@nodedr-restaurant/types';
import { round2 } from '../../common/money';
import { EntitlementService } from '../../common/services/entitlement.service';
import { upiLink } from '../../common/upi';
import { AlertsService } from '../../notifications/alerts.service';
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
  PAYMENT_VERIFY: 'sent a payment confirmation',
};

/** A second tap this soon is the same call. After it, the guest is calling again. */
const CALL_AGAIN_AFTER = 30_000;
const canAskAgain = (askedAt: Date) =>
  Date.now() - askedAt.getTime() >= CALL_AGAIN_AFTER;

type PipelineStage =
  | 'IDLE'
  | 'PLACED'
  | 'ACCEPTED'
  | 'PREPARING'
  | 'READY'
  | 'SERVED'
  | 'BILLED'
  | 'PAID';

@Injectable()
export class QrOrderingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly menu: PublicMenuService,
    private readonly orders: OrdersService,
    private readonly entitlement: EntitlementService,
    private readonly realtime: RealtimeGateway,
    private readonly notifications: NotificationsService,
    private readonly alerts: AlertsService,
  ) {}

  private async table(qrToken: string) {
    const table = await this.menu.resolveTable(qrToken);
    await this.entitlement.assertFeature(
      table.floor.branch.restaurantId,
      'qr_ordering',
    );
    return table;
  }

  private resolveGuest(
    token: string | undefined,
    branchId: string,
    tableId: string,
  ) {
    if (!token) return null;
    return this.menu.verifyGuestSessionToken(token, branchId, tableId);
  }

  async order(qrToken: string, dto: PublicOrderDto) {
    const { items, guestName, notes } = dto;
    const table = await this.table(qrToken);
    if (dto.tableSessionToken) {
      this.menu.verifyTableSessionToken(
        dto.tableSessionToken,
        table.floor.branchId,
        table.id,
      );
    }
    const guest = this.resolveGuest(
      dto.guestSessionToken,
      table.floor.branchId,
      table.id,
    );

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
    if (open) {
      if (guest && !open.customerId) {
        await this.prisma.order.update({
          where: { id: open.id },
          data: { customerId: guest.customerId, guestName: guest.customerName },
        });
      }
      return this.receipt(await this.orders.addItems(branchId, open.id, items));
    }

    const createdById =
      table.assignedWaiterId ?? (await this.menu.houseUserId(branchId));

    return this.receipt(
      await this.orders.createOrder(branchId, createdById, {
        type: 'QR_ORDER',
        tableId: table.id,
        customerId: guest?.customerId,
        guestName: guest?.customerName ?? guestName,
        notes,
        items,
      }),
    );
  }

  private receipt(order: { orderNumber: string }) {
    return { orderNumber: order.orderNumber };
  }

  private computePipelineStage(
    orders: { status: string; items: { status: string }[] }[],
  ): PipelineStage {
    if (orders.length === 0) return 'IDLE';
    if (orders.every((o) => o.status === 'PAID')) return 'PAID';
    if (orders.some((o) => o.status === 'BILLED')) return 'BILLED';

    const activeStatuses = orders
      .flatMap((o) => o.items.map((i) => i.status))
      .filter((s) => s !== 'CANCELLED');

    if (activeStatuses.length === 0) return 'PLACED';
    if (activeStatuses.every((s) => s === 'SERVED')) return 'SERVED';
    if (activeStatuses.some((s) => s === 'READY')) return 'READY';
    if (activeStatuses.some((s) => s === 'PREPARING')) return 'PREPARING';
    if (activeStatuses.some((s) => s === 'ACCEPTED')) return 'ACCEPTED';
    return 'PLACED';
  }

  /**
   * What is on the table now. A paid order stays visible for two hours, but only
   * to a phone that names its bill: the table may already have new guests.
   */
  async status(qrToken: string, bill?: string) {
    const table = await this.table(qrToken);
    const branch = table.floor.branch;
    const recentCutoff = new Date(Date.now() - 2 * 60 * 60 * 1000);

    const [activeOrders, requests, recentTableFeedback] = await Promise.all([
      this.prisma.order.findMany({
        where: {
          tableId: table.id,
          status: { in: ['OPEN', 'PARTIALLY_PAID', 'BILLED'] },
        },
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          orderNumber: true,
          status: true,
          publicToken: true,
          subtotal: true,
          discountAmount: true,
          loyaltyDiscountAmount: true,
          taxAmount: true,
          totalAmount: true,
          createdAt: true,
          updatedAt: true,
          payments: { select: { amount: true } },
          feedback: { select: { id: true } },
          items: {
            select: {
              id: true,
              nameSnapshot: true,
              quantity: true,
              lineTotal: true,
              kitchenNote: true,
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
        orderBy: { createdAt: 'desc' },
        select: {
          type: true,
          note: true,
          createdAt: true,
          acceptedByName: true,
        },
      }),
      this.prisma.feedback.findFirst({
        where: { tableId: table.id, createdAt: { gte: recentCutoff } },
        select: { id: true },
      }),
    ]);

    let orders = activeOrders;
    if (orders.length === 0 && bill) {
      orders = await this.prisma.order.findMany({
        where: {
          tableId: table.id,
          status: 'PAID',
          publicToken: bill,
          updatedAt: { gte: recentCutoff },
        },
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: {
          id: true,
          orderNumber: true,
          status: true,
          publicToken: true,
          subtotal: true,
          discountAmount: true,
          loyaltyDiscountAmount: true,
          taxAmount: true,
          totalAmount: true,
          createdAt: true,
          updatedAt: true,
          payments: { select: { amount: true } },
          feedback: { select: { id: true } },
          items: {
            select: {
              id: true,
              nameSnapshot: true,
              quantity: true,
              lineTotal: true,
              kitchenNote: true,
              kotItems: {
                select: { status: true },
                orderBy: { id: 'desc' },
                take: 1,
              },
            },
          },
        },
      });
    }

    // Lazily ensure the primary order has a publicToken so the guest can open /bill/:token.
    let publicBillToken = orders[0]?.publicToken ?? null;
    if (orders[0] && !publicBillToken) {
      publicBillToken = randomBytes(18).toString('base64url');
      await this.prisma.order.update({
        where: { id: orders[0].id },
        data: { publicToken: publicBillToken },
      });
    }

    const subtotal = round2(
      orders.reduce((s, o) => s + Number(o.subtotal), 0),
    );
    const discount = round2(
      orders.reduce(
        (s, o) =>
          s + Number(o.discountAmount) + Number(o.loyaltyDiscountAmount),
        0,
      ),
    );
    const tax = round2(orders.reduce((s, o) => s + Number(o.taxAmount), 0));
    const total = round2(
      orders.reduce((s, o) => s + Number(o.totalAmount), 0),
    );
    const paid = round2(
      orders.reduce(
        (s, o) =>
          s + o.payments.reduce((ps, p) => ps + Number(p.amount), 0),
        0,
      ),
    );
    const due = Math.max(
      0,
      round2(
        orders
          .filter((o) => o.status !== 'PAID')
          .reduce(
            (s, o) =>
              s +
              Math.max(
                0,
                Number(o.totalAmount) -
                  o.payments.reduce((ps, p) => ps + Number(p.amount), 0),
              ),
            0,
          ),
      ),
    );

    const mappedItems = orders.flatMap((o) =>
      o.items.map((i) => ({
        id: i.id,
        name: i.nameSnapshot,
        quantity: i.quantity,
        lineTotal: Number(i.lineTotal),
        kitchenNote: i.kitchenNote,
        orderNumber: o.orderNumber,
        status: i.kotItems[0]?.status ?? 'NEW',
      })),
    );

    const stage = this.computePipelineStage(
      orders.map((o) => ({
        status: o.status,
        items: o.items.map((i) => ({
          status: i.kotItems[0]?.status ?? 'NEW',
        })),
      })),
    );

    const orderNumbers = orders.map((o) => o.orderNumber);

    return {
      total,
      orderNumbers,
      summary: {
        subtotal,
        discount,
        tax,
        total,
        paid,
        due,
        stage,
      },
      orders: orders.map((o) => {
        const orderPaid = round2(
          o.payments.reduce((ps, p) => ps + Number(p.amount), 0),
        );
        return {
          id: o.id,
          orderNumber: o.orderNumber,
          status: o.status,
          publicToken:
            o.id === orders[0]?.id ? publicBillToken : o.publicToken,
          total: Number(o.totalAmount),
          paid: orderPaid,
          due: Math.max(0, round2(Number(o.totalAmount) - orderPaid)),
          createdAt: o.createdAt,
        };
      }),
      items: mappedItems,
      upiLink:
        due > 0 && branch.upiVpa
          ? upiLink({
              vpa: branch.upiVpa,
              name: branch.restaurant.name,
              amount: due,
              note: orderNumbers.length
                ? `Table ${table.number} · ${orderNumbers.join(', ')}`
                : `Table ${table.number}`,
            })
          : null,
      upiVpa: branch.upiVpa ?? null,
      currency: branch.restaurant.currency,
      publicBillToken,
      openRequests: requests.map((r) => r.type),
      // Guests see a first name only.
      requestDetails: requests.map((r) => ({
        ...r,
        acceptedByName: r.acceptedByName?.split(' ')[0] ?? null,
        canAskAgain: canAskAgain(r.createdAt),
      })),
      feedbackGiven:
        Boolean(recentTableFeedback) || orders.some((o) => Boolean(o.feedback)),
      googleReviewUrl: branch.googleReviewUrl ?? null,
    };
  }

  async request(
    qrToken: string,
    type: ServiceRequestType,
    note?: string,
    guestSessionToken?: string,
  ) {
    const table = await this.table(qrToken);
    const branchId = table.floor.branchId;
    const guest = this.resolveGuest(guestSessionToken, branchId, table.id);

    const open = await this.prisma.serviceRequest.findFirst({
      where: { tableId: table.id, type, resolvedAt: null },
    });
    const again = open !== null && canAskAgain(open.createdAt);
    if (open && !again) {
      if (type === 'PAYMENT_VERIFY' && note) {
        await this.prisma.serviceRequest.update({
          where: { id: open.id },
          data: { note, customerName: guest?.customerName ?? open.customerName },
        });
      }
      return { ok: true };
    }

    let requestId: string;
    if (open) {
      // Nobody has marked the first call done, so it rings afresh rather than
      // becoming a second line in the staff list. Matching on createdAt lets
      // only one of two simultaneous taps through.
      const { count } = await this.prisma.serviceRequest.updateMany({
        where: { id: open.id, createdAt: open.createdAt, resolvedAt: null },
        data: {
          createdAt: new Date(),
          acceptedAt: null,
          acceptedByName: null,
          note: note ?? open.note,
          customerName: guest?.customerName ?? open.customerName,
        },
      });
      if (count === 0) return { ok: true };
      requestId = open.id;
    } else {
      const created = await this.prisma.serviceRequest.create({
        data: {
          branchId,
          tableId: table.id,
          type,
          note: note ?? null,
          customerName: guest?.customerName ?? null,
        },
      });
      requestId = created.id;
    }
    void this.alerts.ring('call', [requestId]);
    this.realtime.emitToBranch(branchId, 'service.requested', {
      tableId: table.id,
      type,
      note,
    });
    const tableLabel = table.name ?? `Table ${table.number}`;
    const payload = {
      type: 'service.requested',
      title: tableLabel,
      body: `${tableLabel}${guest ? ` (${guest.customerName})` : ''} ${REQUEST_LABELS[type]}${again ? ' again' : ''}${note ? ` — ${note}` : ''}`,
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

  async paymentIntent(qrToken: string, dto: GuestPaymentIntentDto) {
    const table = await this.table(qrToken);
    const branchId = table.floor.branchId;
    const guest = this.resolveGuest(dto.guestSessionToken, branchId, table.id);

    const openOrders = await this.prisma.order.findMany({
      where: {
        tableId: table.id,
        status: { in: ['OPEN', 'PARTIALLY_PAID', 'BILLED'] },
      },
      include: { payments: { select: { amount: true } } },
    });
    const due = round2(
      openOrders.reduce(
        (s, o) =>
          s +
          Math.max(
            0,
            Number(o.totalAmount) -
              o.payments.reduce((ps, p) => ps + Number(p.amount), 0),
          ),
        0,
      ),
    );
    if (due <= 0) {
      throw new BadRequestException('There is no unpaid balance on this table');
    }

    const amount = round2(Math.min(dto.amount, due));
    const currency = table.floor.branch.restaurant.currency || 'INR';
    const amountLabel = `${currency} ${amount.toFixed(2)}`;
    const note =
      dto.method === 'UPI'
        ? `UPI paid ${amountLabel}${dto.reference ? ` · Ref: ${dto.reference}` : ''}`
        : dto.method === 'CARD'
          ? `Card machine requested at table · ${amountLabel}`
          : `Cash payment ready at table · ${amountLabel}`;

    await this.request(qrToken, 'PAYMENT_VERIFY', note, dto.guestSessionToken);
    await this.notifications.notifyByPermission(branchId, 'orders.create', {
      type: 'payment.claimed',
      title: `${table.name ?? `Table ${table.number}`} payment`,
      body: `${guest ? `${guest.customerName}: ` : ''}${note}`,
      entity: 'Table',
      entityId: table.id,
    });

    return {
      ok: true,
      amount,
      method: dto.method,
      reference: dto.reference ?? null,
      note,
    };
  }

  async submitTableFeedback(qrToken: string, dto: GuestTableFeedbackDto) {
    const table = await this.table(qrToken);
    const branch = table.floor.branch;
    const guest = this.resolveGuest(
      dto.guestSessionToken,
      branch.id,
      table.id,
    );

    const recentCutoff = new Date(Date.now() - 6 * 60 * 60 * 1000);
    const latestOrder = await this.prisma.order.findFirst({
      where: {
        tableId: table.id,
        createdAt: { gte: recentCutoff },
        feedback: { is: null },
      },
      orderBy: { createdAt: 'desc' },
      select: { id: true, orderNumber: true },
    });

    const feedback = await this.prisma.feedback.create({
      data: {
        branchId: branch.id,
        tableId: table.id,
        orderId: latestOrder?.id ?? null,
        customerId: guest?.customerId ?? null,
        rating: dto.rating,
        food: dto.food,
        service: dto.service,
        ambience: dto.ambience,
        comment: dto.comment,
        guestName: guest?.customerName ?? dto.guestName,
        guestPhone: guest?.customerPhone ?? dto.guestPhone,
      },
    });

    if (dto.rating <= 2) {
      await this.notifications.notifyByPermission(branch.id, 'feedback.view', {
        type: 'feedback.low',
        title: `${dto.rating}-star feedback`,
        body: `${table.name ?? `Table ${table.number}`}${dto.comment ? `: ${dto.comment.slice(0, 100)}` : ''}`,
        entity: 'Feedback',
        entityId: feedback.id,
      });
    }

    return {
      ok: true,
      googleReviewUrl: branch.googleReviewUrl ?? null,
    };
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
