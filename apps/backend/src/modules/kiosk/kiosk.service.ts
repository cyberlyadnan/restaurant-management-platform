import { randomBytes } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import type { KioskOrderDto } from '@nodedr-restaurant/types';
import { EntitlementService } from '../../common/services/entitlement.service';
import { PrismaService } from '../../prisma/prisma.service';
import { OrdersService } from '../orders/orders.service';
import { PublicMenuService } from '../public/public-menu.service';

@Injectable()
export class KioskService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly menu: PublicMenuService,
    private readonly orders: OrdersService,
    private readonly entitlement: EntitlementService,
  ) {}

  /** The kiosk's address. Renewing it switches off every tablet using the old one. */
  async link(branchId: string, renew: boolean) {
    const branch = await this.prisma.branch.findUniqueOrThrow({
      where: { id: branchId },
      select: { kioskToken: true },
    });
    let token = branch.kioskToken;
    if (renew || !token) {
      token = randomBytes(18).toString('base64url');
      await this.prisma.branch.update({
        where: { id: branchId },
        data: { kioskToken: token },
      });
    }
    return { path: `/kiosk/${token}` };
  }

  private async outlet(token: string) {
    const branch = await this.prisma.branch.findUnique({
      where: { kioskToken: token },
      include: { restaurant: true },
    });
    if (!branch) throw new NotFoundException('This kiosk link is not valid');
    await this.entitlement.assertFeature(branch.restaurantId, 'kiosk');
    return {
      branch,
      timeZone: branch.restaurant.timezone || 'Asia/Kolkata',
    };
  }

  async open(token: string) {
    const { branch, timeZone } = await this.outlet(token);
    return {
      restaurantName: branch.restaurant.name,
      logoUrl: branch.restaurant.logoUrl,
      branchName: branch.name,
      categories: (await this.menu.categories(branch.id, timeZone)).filter(
        (c) => c.items.length > 0,
      ),
    };
  }

  async order(token: string, dto: KioskOrderDto) {
    const { branch, timeZone } = await this.outlet(token);
    await this.entitlement.assertActiveSubscription(branch.restaurantId);
    await this.menu.priceOrder(branch.id, timeZone, dto.items);
    const order = await this.orders.createOrder(
      branch.id,
      await this.menu.houseUserId(branch.id),
      {
        type: 'KIOSK',
        guestName: dto.guestName ?? undefined,
        notes: dto.eatIn ? 'Eating in' : 'Takeaway, pack it',
        items: dto.items,
      },
    );
    return {
      orderNumber: order.orderNumber,
      total: Number(order.totalAmount),
      upiVpa: branch.upiVpa,
    };
  }
}
