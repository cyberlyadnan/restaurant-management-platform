import { randomBytes } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import { round2 } from '../../common/money';
import { upiLink } from '../../common/upi';
import { EntitlementService } from '../../common/services/entitlement.service';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class DigitalBillService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly entitlement: EntitlementService,
  ) {}

  async share(branchId: string, orderId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, branchId },
      select: {
        id: true,
        publicToken: true,
        customer: { select: { phone: true } },
      },
    });
    if (!order) throw new NotFoundException('Order not found');
    const token =
      order.publicToken ??
      (
        await this.prisma.order.update({
          where: { id: orderId },
          data: { publicToken: randomBytes(18).toString('base64url') },
        })
      ).publicToken!;
    return { path: `/bill/${token}`, phone: order.customer?.phone ?? null };
  }

  // Anyone holding the link can open this, so it carries the bill only: no
  // guest name, phone or staff details.
  async publicBill(token: string) {
    const order = await this.prisma.order.findUnique({
      where: { publicToken: token },
      include: {
        table: { select: { number: true, name: true } },
        items: { include: { modifiers: true } },
        payments: { select: { method: true, amount: true } },
        feedback: { select: { id: true } },
        branch: { include: { restaurant: true } },
      },
    });
    if (!order) throw new NotFoundException('This bill link is not valid');

    const { branch } = order;
    const paid = round2(
      order.payments.reduce((s, p) => s + Number(p.amount), 0),
    );
    const due =
      order.status === 'OPEN' || order.status === 'PARTIALLY_PAID'
        ? Math.max(0, round2(Number(order.totalAmount) - paid))
        : 0;
    return {
      restaurantName: branch.restaurant.name,
      logoUrl: branch.restaurant.logoUrl,
      currency: branch.restaurant.currency,
      branch: {
        name: branch.name,
        address: branch.address,
        phone: branch.phone,
        gstNumber: branch.gstNumber,
      },
      footer: branch.receiptFooter,
      orderNumber: order.orderNumber,
      status: order.status,
      type: order.type,
      table: order.table?.name ?? order.table?.number ?? null,
      date: order.billedAt ?? order.createdAt,
      items: order.items.map((i) => ({
        name: i.nameSnapshot,
        quantity: i.quantity,
        lineTotal: Number(i.lineTotal),
        modifiers: i.modifiers.map((m) => m.nameSnapshot),
      })),
      subtotal: Number(order.subtotal),
      discount: round2(
        Number(order.discountAmount) + Number(order.loyaltyDiscountAmount),
      ),
      tax: Number(order.taxAmount),
      tip: Number(order.tipAmount),
      total: Number(order.totalAmount),
      payments: order.payments.map((p) => ({
        method: p.method,
        amount: Number(p.amount),
      })),
      due,
      upiLink:
        due > 0 && branch.upiVpa
          ? upiLink({
              vpa: branch.upiVpa,
              name: branch.restaurant.name,
              amount: due,
              note: `Bill ${order.orderNumber}`,
            })
          : null,
      feedbackEnabled: await this.entitlement.canUseFeature(
        branch.restaurantId,
        'feedback',
      ),
      feedbackGiven: Boolean(order.feedback),
      googleReviewUrl: branch.googleReviewUrl,
    };
  }
}
