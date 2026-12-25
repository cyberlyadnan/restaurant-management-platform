import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { DeliveryStatus } from '@prisma/client';
import type { DeliveryDto } from '@nodedr-restaurant/types';
import { PrismaService } from '../../prisma/prisma.service';
import { RealtimeGateway } from '../../realtime/realtime.gateway';
import { OrdersService } from '../orders/orders.service';

const NEXT: Record<DeliveryStatus, DeliveryStatus[]> = {
  PENDING: ['ASSIGNED', 'FAILED'],
  ASSIGNED: ['PENDING', 'PICKED_UP', 'FAILED'],
  PICKED_UP: ['DELIVERED', 'FAILED'],
  DELIVERED: [],
  FAILED: ['PENDING'],
};

@Injectable()
export class DeliveryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orders: OrdersService,
    private readonly realtime: RealtimeGateway,
  ) {}

  async board(branchId: string) {
    const since = new Date(Date.now() - 24 * 3_600_000);
    const [deliveries, riders] = await Promise.all([
      this.prisma.delivery.findMany({
        where: {
          order: { branchId, status: { not: 'CANCELLED' } },
          OR: [
            { status: { notIn: ['DELIVERED', 'FAILED'] } },
            { createdAt: { gte: since } },
          ],
        },
        orderBy: { createdAt: 'desc' },
        include: {
          rider: { select: { id: true, name: true, phone: true } },
          order: {
            select: {
              id: true,
              orderNumber: true,
              totalAmount: true,
              status: true,
              items: { select: { nameSnapshot: true, quantity: true } },
              kots: { select: { status: true } },
            },
          },
        },
      }),
      this.prisma.user.findMany({
        where: {
          isActive: true,
          branches: { some: { branchId } },
          role: { name: 'DELIVERY_STAFF' },
        },
        select: { id: true, name: true, phone: true },
        orderBy: { name: 'asc' },
      }),
    ]);
    return {
      riders,
      deliveries: deliveries.map(({ order: { kots, ...order }, ...d }) => ({
        ...d,
        order: { ...order, totalAmount: Number(order.totalAmount) },
        kitchenReady:
          kots.length > 0 &&
          kots.every((k) => k.status === 'READY' || k.status === 'SERVED'),
      })),
    };
  }

  async create(branchId: string, userId: string, dto: DeliveryDto) {
    const order = await this.orders.createOrder(branchId, userId, {
      type: 'DELIVERY',
      guestName: dto.contactName.slice(0, 60),
      notes: dto.notes,
      items: dto.items,
    });
    return this.prisma.delivery.create({
      data: {
        orderId: order.id,
        channel: dto.channel,
        channelRef: dto.channelRef || null,
        contactName: dto.contactName,
        contactPhone: dto.contactPhone,
        address: dto.address,
        landmark: dto.landmark || null,
      },
    });
  }

  async update(
    branchId: string,
    id: string,
    dto: { riderId?: string | null; status?: DeliveryStatus },
  ) {
    const delivery = await this.prisma.delivery.findFirst({
      where: { id, order: { branchId } },
    });
    if (!delivery) throw new NotFoundException('Delivery not found');

    if (dto.riderId) {
      const rider = await this.prisma.user.findFirst({
        where: {
          id: dto.riderId,
          isActive: true,
          branches: { some: { branchId } },
        },
      });
      if (!rider)
        throw new BadRequestException('Rider not found at this outlet');
    }
    const riderId = dto.riderId === undefined ? delivery.riderId : dto.riderId;
    // Choosing a rider for a waiting order is what assigns it.
    const status =
      dto.status ??
      (dto.riderId && delivery.status === 'PENDING'
        ? 'ASSIGNED'
        : delivery.status);
    if (status !== delivery.status && !NEXT[delivery.status].includes(status)) {
      throw new BadRequestException(
        `A delivery cannot go from ${delivery.status} to ${status}`,
      );
    }
    if ((status === 'ASSIGNED' || status === 'PICKED_UP') && !riderId) {
      throw new BadRequestException('Choose a rider first');
    }

    const now = new Date();
    const updated = await this.prisma.delivery.update({
      where: { id },
      data: {
        riderId: status === 'PENDING' ? null : riderId,
        status,
        ...(status !== delivery.status
          ? {
              assignedAt:
                status === 'ASSIGNED'
                  ? now
                  : status === 'PENDING'
                    ? null
                    : undefined,
              pickedUpAt: status === 'PICKED_UP' ? now : undefined,
              deliveredAt: status === 'DELIVERED' ? now : undefined,
            }
          : {}),
      },
    });
    this.realtime.emitToBranch(branchId, 'delivery.updated', { id });
    return updated;
  }
}
