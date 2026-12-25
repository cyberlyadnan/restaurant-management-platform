import { ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { OrdersService } from '../orders/orders.service';

const RUNNING = ['OPEN', 'PARTIALLY_PAID', 'BILLED'] as const;

/** Everything a waiter needs on one phone screen, in one request. */
@Injectable()
export class CaptainService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orders: OrdersService,
  ) {}

  async floor(branchId: string) {
    const [floors, calls] = await Promise.all([
      this.prisma.floor.findMany({
        where: { branchId },
        orderBy: { name: 'asc' },
        select: {
          id: true,
          name: true,
          tables: {
            where: { mergedWithTableId: null },
            select: {
              id: true,
              number: true,
              name: true,
              capacity: true,
              status: true,
              statusSince: true,
              assignedWaiterId: true,
              assignedWaiter: { select: { name: true } },
              orders: {
                where: { status: { in: [...RUNNING] } },
                orderBy: { createdAt: 'desc' },
                select: {
                  id: true,
                  orderNumber: true,
                  status: true,
                  totalAmount: true,
                  createdAt: true,
                  kots: {
                    where: { status: { not: 'CANCELLED' } },
                    select: {
                      id: true,
                      ticketNumber: true,
                      status: true,
                      readyAt: true,
                      items: {
                        select: {
                          orderItem: {
                            select: { nameSnapshot: true, quantity: true },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      }),
      this.prisma.serviceRequest.findMany({
        where: { branchId, resolvedAt: null },
        orderBy: { createdAt: 'asc' },
        select: { id: true, tableId: true, type: true, createdAt: true },
      }),
    ]);
    const byNumber = new Intl.Collator('en', { numeric: true });
    return {
      floors: floors.map((floor) => ({
        ...floor,
        tables: floor.tables
          .sort((a, b) => byNumber.compare(a.number, b.number))
          .map(({ orders, assignedWaiter, ...table }) => ({
            ...table,
            waiter: assignedWaiter?.name ?? null,
            orders: orders.map(({ kots, ...order }) => ({
              ...order,
              totalAmount: Number(order.totalAmount),
              cooking: kots.filter(
                (k) => k.status !== 'READY' && k.status !== 'SERVED',
              ).length,
              ready: kots
                .filter((k) => k.status === 'READY')
                .map((k) => ({
                  id: k.id,
                  ticketNumber: k.ticketNumber,
                  readyAt: k.readyAt,
                  items: k.items.map((i) => ({
                    name: i.orderItem.nameSnapshot,
                    quantity: i.orderItem.quantity,
                  })),
                })),
            })),
          })),
      })),
      calls,
    };
  }

  /** A waiter may say "served", and only about food the kitchen has finished. */
  async served(branchId: string, kotId: string) {
    const ticket = await this.prisma.kot.findFirst({
      where: { id: kotId, order: { branchId }, status: 'READY' },
      select: { id: true },
    });
    if (!ticket) throw new ConflictException('This food is not waiting to go');
    await this.orders.updateKotStatus(branchId, kotId, 'SERVED');
    return { ok: true };
  }
}
