import { randomBytes } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EntitlementService } from '../../common/services/entitlement.service';
import { PrismaService } from '../../prisma/prisma.service';

const WINDOW_MS = 4 * 3_600_000;

@Injectable()
export class OrderDisplayService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly entitlement: EntitlementService,
  ) {}

  async link(branchId: string, renew: boolean) {
    const branch = await this.prisma.branch.findUniqueOrThrow({
      where: { id: branchId },
      select: { displayToken: true },
    });
    const token =
      !renew && branch.displayToken
        ? branch.displayToken
        : (
            await this.prisma.branch.update({
              where: { id: branchId },
              data: { displayToken: randomBytes(18).toString('base64url') },
            })
          ).displayToken!;
    return { path: `/display/${token}` };
  }

  // Shown on a TV facing guests: order numbers and nothing else about anyone.
  async board(token: string) {
    const branch = await this.prisma.branch.findUnique({
      where: { displayToken: token },
      select: {
        id: true,
        name: true,
        restaurantId: true,
        restaurant: { select: { name: true, logoUrl: true } },
      },
    });
    if (!branch) throw new NotFoundException('This display link is not valid');
    await this.entitlement.assertFeature(branch.restaurantId, 'order_display');

    const orders = await this.prisma.order.findMany({
      where: {
        branchId: branch.id,
        type: { notIn: ['DINE_IN', 'DELIVERY'] },
        status: { not: 'CANCELLED' },
        createdAt: { gte: new Date(Date.now() - WINDOW_MS) },
        kots: { some: { status: { notIn: ['SERVED', 'CANCELLED'] } } },
      },
      orderBy: { createdAt: 'asc' },
      select: {
        orderNumber: true,
        tableId: true,
        createdAt: true,
        kots: {
          where: { status: { not: 'CANCELLED' } },
          select: { status: true, readyAt: true },
        },
      },
    });
    // A QR order placed at a table is brought to the guest, not called out.
    const waiting = orders.filter((o) => !o.tableId);
    const isReady = (o: (typeof waiting)[number]) =>
      o.kots.every((k) => k.status === 'READY' || k.status === 'SERVED');
    return {
      restaurantName: branch.restaurant.name,
      logoUrl: branch.restaurant.logoUrl,
      branchName: branch.name,
      preparing: waiting
        .filter((o) => !isReady(o))
        .map((o) => ({ number: o.orderNumber, since: o.createdAt })),
      ready: waiting
        .filter(isReady)
        .map((o) => ({
          number: o.orderNumber,
          since: o.kots.reduce<Date | null>(
            (d, k) => (k.readyAt && (!d || k.readyAt > d) ? k.readyAt : d),
            null,
          ),
        }))
        .sort((a, b) => (b.since?.getTime() ?? 0) - (a.since?.getTime() ?? 0)),
    };
  }
}
