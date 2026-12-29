import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { CateringEvent, EventStatus, Prisma } from '@prisma/client';
import {
  eventTotals,
  type EventDto,
  type EventLineDto,
  type MoneyInDto,
} from '@nodedr-restaurant/types';
import { round2 } from '../../common/money';
import { EntitlementService } from '../../common/services/entitlement.service';
import { NotificationsService } from '../../notifications/notifications.service';
import { PrismaService } from '../../prisma/prisma.service';
import { ShiftsService } from '../shifts/shifts.service';

const plain = (e: CateringEvent) => ({
  ...e,
  discount: Number(e.discount),
  taxPercent: Number(e.taxPercent),
  subtotal: Number(e.subtotal),
  total: Number(e.total),
});
const paidSum = (payments: { amount: Prisma.Decimal }[]) =>
  round2(payments.reduce((sum, p) => sum + Number(p.amount), 0));

@Injectable()
export class EventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly shifts: ShiftsService,
    private readonly notifications: NotificationsService,
    private readonly entitlement: EntitlementService,
  ) {}

  async list(branchId: string) {
    const events = await this.prisma.cateringEvent.findMany({
      where: { branchId },
      orderBy: { eventDate: 'asc' },
      include: { payments: { select: { amount: true } } },
    });
    return events.map(({ payments, ...e }) => ({
      ...plain(e),
      paid: paidSum(payments),
    }));
  }

  private async find(branchId: string, id: string) {
    const event = await this.prisma.cateringEvent.findFirst({
      where: { id, branchId },
      include: {
        payments: {
          orderBy: { createdAt: 'asc' },
          include: { createdBy: { select: { name: true } } },
        },
      },
    });
    if (!event) throw new NotFoundException('Event not found');
    return event;
  }

  async get(branchId: string, id: string) {
    const { payments, ...event } = await this.find(branchId, id);
    return {
      ...plain(event),
      paid: paidSum(payments),
      payments: payments.map((p) => ({ ...p, amount: Number(p.amount) })),
    };
  }

  async save(branchId: string, dto: EventDto, id?: string) {
    const { subtotal, total } = eventTotals(dto);
    if (dto.discount > subtotal)
      throw new BadRequestException('The discount is larger than the quote');
    const data = {
      ...dto,
      lines: dto.lines as unknown as Prisma.InputJsonValue,
      subtotal,
      total,
    };
    if (!id) {
      const event = await this.prisma.cateringEvent.create({
        data: {
          ...data,
          branchId,
          publicToken: randomBytes(18).toString('base64url'),
        },
      });
      return { id: event.id };
    }
    const before = await this.find(branchId, id);
    await this.prisma.cateringEvent.update({
      where: { id },
      data: {
        ...data,
        // The host agreed to the old figure, not to this one.
        ...(Number(before.total) !== total ? { acceptedAt: null } : {}),
      },
    });
    return { id };
  }

  async setStatus(branchId: string, id: string, status: EventStatus) {
    const event = await this.find(branchId, id);
    if (status === 'QUOTED' && Number(event.total) <= 0)
      throw new BadRequestException('Add what you are charging for first');
    await this.prisma.cateringEvent.update({ where: { id }, data: { status } });
    return { ok: true };
  }

  async pay(branchId: string, id: string, userId: string, dto: MoneyInDto) {
    const event = await this.find(branchId, id);
    const due = round2(Number(event.total) - paidSum(event.payments));
    const amount = round2(dto.amount);
    if (amount > due)
      throw new BadRequestException(
        due > 0 ? `Only ₹${due} is left to pay` : 'This event is fully paid',
      );
    await this.prisma.$transaction(async (tx) => {
      await tx.eventPayment.create({
        data: {
          eventId: id,
          amount,
          method: dto.method,
          note: dto.note,
          createdById: userId,
        },
      });
      // An advance is what turns a quote into a booking.
      if (event.status === 'ENQUIRY' || event.status === 'QUOTED')
        await tx.cateringEvent.update({
          where: { id },
          data: { status: 'CONFIRMED' },
        });
      if (dto.method === 'CASH')
        await this.shifts.recordOtherCash(
          tx,
          branchId,
          userId,
          amount,
          `Event: ${event.title}`,
        );
    });
    return { ok: true };
  }

  // ---- the quotation link ----

  private async byToken(token: string) {
    const event = await this.prisma.cateringEvent.findUnique({
      where: { publicToken: token },
      include: {
        payments: { select: { amount: true } },
        branch: { include: { restaurant: true } },
      },
    });
    if (!event || event.status === 'ENQUIRY' || event.status === 'LOST')
      throw new NotFoundException('This quotation is not available');
    await this.entitlement.assertFeature(event.branch.restaurantId, 'events');
    return event;
  }

  async quote(token: string) {
    const event = await this.byToken(token);
    const { branch } = event;
    return {
      title: event.title,
      kind: event.kind,
      status: event.status,
      hostName: event.hostName,
      eventDate: event.eventDate,
      startTime: event.startTime,
      endTime: event.endTime,
      guests: event.guests,
      venue: event.venue,
      lines: event.lines as unknown as EventLineDto[],
      discount: Number(event.discount),
      taxPercent: Number(event.taxPercent),
      subtotal: Number(event.subtotal),
      total: Number(event.total),
      paid: paidSum(event.payments),
      terms: event.terms,
      acceptedAt: event.acceptedAt,
      updatedAt: event.updatedAt,
      restaurantName: branch.restaurant.name,
      logoUrl: branch.restaurant.logoUrl,
      branchName: branch.name,
      address: branch.address,
      phone: branch.phone,
      gstNumber: branch.gstNumber,
      upiVpa: branch.upiVpa,
    };
  }

  async accept(token: string, total: number) {
    const event = await this.byToken(token);
    if (event.acceptedAt) return { ok: true };
    // The page may have been open since before the last change.
    if (total !== Number(event.total))
      throw new BadRequestException(
        'The quotation has changed. Reload the page to see the new one.',
      );
    await this.prisma.cateringEvent.update({
      where: { id: event.id },
      data: {
        acceptedAt: new Date(),
        ...(event.status === 'QUOTED' ? { status: 'CONFIRMED' as const } : {}),
      },
    });
    await this.notifications.notifyByPermission(
      event.branchId,
      'events.manage',
      {
        type: 'event.accepted',
        title: `${event.hostName} accepted your quotation`,
        body: `${event.title}, ${event.eventDate}, ₹${Number(event.total)}`,
        entity: 'CateringEvent',
        entityId: event.id,
      },
    );
    return { ok: true };
  }
}
