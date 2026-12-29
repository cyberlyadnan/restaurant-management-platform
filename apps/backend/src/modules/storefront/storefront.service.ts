import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  CartItemDto,
  OnlineOrderDecision,
  OnlineOrderDto,
  SiteBookingDto,
  SiteDto,
} from '@nodedr-restaurant/types';
import { round2 } from '../../common/money';
import { EntitlementService } from '../../common/services/entitlement.service';
import { addDays, dayKey, startOfDay } from '../../common/time';
import { AlertsService } from '../../notifications/alerts.service';
import { NotificationsService } from '../../notifications/notifications.service';
import { PrismaService } from '../../prisma/prisma.service';
import { RealtimeGateway } from '../../realtime/realtime.gateway';
import { DeliveryService } from '../delivery/delivery.service';
import { OrdersService } from '../orders/orders.service';
import { PublicMenuService } from '../public/public-menu.service';
import { ReservationsService } from '../reservations/reservations.service';
import { siteOpen } from './site-hours';

const DAY_MS = 86_400_000;

@Injectable()
export class StorefrontService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly menu: PublicMenuService,
    private readonly orders: OrdersService,
    private readonly deliveries: DeliveryService,
    private readonly reservations: ReservationsService,
    private readonly entitlement: EntitlementService,
    private readonly notifications: NotificationsService,
    private readonly alerts: AlertsService,
    private readonly realtime: RealtimeGateway,
  ) {}

  // ---- the restaurant's side ----

  async settings(branchId: string) {
    const branch = await this.prisma.branch.findUniqueOrThrow({
      where: { id: branchId },
      include: { site: true, restaurant: { select: { name: true } } },
    });
    if (branch.site)
      return { ...branch.site, minOrder: Number(branch.site.minOrder) };
    const slug = `${branch.restaurant.name} ${branch.name}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 40)
      .replace(/^-+|-+$/g, '');
    return {
      slug,
      isPublished: false,
      headline: '',
      about: '',
      heroUrl: null,
      theme: 'evergreen',
      opensAt: '11:00',
      closesAt: '23:00',
      closedDays: [],
      acceptsPickup: true,
      acceptsDelivery: true,
      acceptsBookings: true,
      minOrder: 0,
      deliveryNote: null,
      prepMinutes: 30,
    };
  }

  async save(branchId: string, dto: SiteDto) {
    const taken = await this.prisma.storefrontSite.findFirst({
      where: { slug: dto.slug, branchId: { not: branchId } },
    });
    if (taken)
      throw new ConflictException(
        'Another restaurant has that address. Try adding your area.',
      );
    await this.prisma.storefrontSite.upsert({
      where: { branchId },
      update: dto,
      create: { ...dto, branchId },
    });
    return this.settings(branchId);
  }

  async inbox(branchId: string) {
    const orders = await this.prisma.onlineOrder.findMany({
      where: {
        branchId,
        OR: [
          { status: 'PENDING' },
          { createdAt: { gte: new Date(Date.now() - DAY_MS) } },
        ],
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
      omit: { items: true },
      include: {
        order: { select: { id: true, orderNumber: true, status: true } },
      },
    });
    return orders.map((o) => ({
      ...o,
      total: Number(o.total),
    }));
  }

  async decide(
    branchId: string,
    id: string,
    userId: string,
    decision: OnlineOrderDecision,
  ) {
    // Claimed first, so two people pressing Accept make one kitchen ticket.
    const { count } = await this.prisma.onlineOrder.updateMany({
      where: { id, branchId, status: 'PENDING' },
      data: decision.accept
        ? {
            status: 'ACCEPTED',
            readyMinutes: decision.readyMinutes,
            decidedAt: new Date(),
          }
        : {
            status: 'REJECTED',
            rejectReason: decision.reason,
            decidedAt: new Date(),
          },
    });
    if (count === 0)
      throw new ConflictException('Someone has already answered this order');
    if (decision.accept) {
      try {
        await this.createRealOrder(branchId, id, userId);
      } catch (error) {
        await this.prisma.onlineOrder.update({
          where: { id },
          data: { status: 'PENDING', readyMinutes: null, decidedAt: null },
        });
        throw error;
      }
    }
    this.changed(branchId);
    return { ok: true };
  }

  private async createRealOrder(branchId: string, id: string, userId: string) {
    const online = await this.prisma.onlineOrder.findUniqueOrThrow({
      where: { id },
    });
    const items = online.items as unknown as CartItemDto[];
    const orderId = online.isDelivery
      ? (
          await this.deliveries.create(branchId, userId, {
            channel: 'WEBSITE',
            contactName: online.contactName,
            contactPhone: online.contactPhone,
            address: online.address ?? '',
            landmark: online.landmark ?? undefined,
            notes: online.notes ?? undefined,
            items,
          })
        ).orderId
      : (
          await this.orders.createOrder(branchId, userId, {
            type: 'TAKEAWAY',
            guestName: online.contactName,
            notes: online.notes ?? undefined,
            items,
          })
        ).id;
    await this.prisma.onlineOrder.update({
      where: { id },
      data: { orderId },
    });
  }

  private changed(branchId: string) {
    this.realtime.emitToBranch(branchId, 'data.changed', {
      key: 'online-orders',
    });
  }

  // ---- the guest's side ----

  private async live(slug: string) {
    const site = await this.prisma.storefrontSite.findUnique({
      where: { slug: slug.toLowerCase() },
      include: { branch: { include: { restaurant: true } } },
    });
    if (
      !site?.isPublished ||
      !site.branch.isActive ||
      !(await this.entitlement.canUseFeature(
        site.branch.restaurantId,
        'storefront',
      ))
    ) {
      throw new NotFoundException('This page is not available');
    }
    return {
      site,
      branch: site.branch,
      timeZone: site.branch.restaurant.timezone || 'Asia/Kolkata',
    };
  }

  async page(slug: string) {
    const { site, branch, timeZone } = await this.live(slug);
    return {
      slug: site.slug,
      restaurantName: branch.restaurant.name,
      logoUrl: branch.restaurant.logoUrl,
      branchName: branch.name,
      address: branch.address,
      phone: branch.phone,
      headline: site.headline,
      about: site.about,
      heroUrl: site.heroUrl,
      theme: site.theme,
      opensAt: site.opensAt,
      closesAt: site.closesAt,
      closedDays: site.closedDays,
      acceptsPickup: site.acceptsPickup,
      acceptsDelivery: site.acceptsDelivery,
      acceptsBookings: site.acceptsBookings,
      minOrder: Number(site.minOrder),
      deliveryNote: site.deliveryNote,
      prepMinutes: site.prepMinutes,
      openNow: siteOpen(site, new Date(), timeZone),
      today: dayKey(new Date(), timeZone),
      categories: (await this.menu.categories(branch.id, timeZone)).filter(
        (c) => c.items.length > 0,
      ),
    };
  }

  async place(slug: string, dto: OnlineOrderDto) {
    const { site, branch, timeZone } = await this.live(slug);
    await this.entitlement.assertActiveSubscription(branch.restaurantId);
    if (dto.isDelivery ? !site.acceptsDelivery : !site.acceptsPickup)
      throw new BadRequestException(
        dto.isDelivery
          ? 'This restaurant does not deliver'
          : 'This restaurant does not take pickup orders',
      );
    if (!siteOpen(site, new Date(), timeZone))
      throw new BadRequestException('The kitchen is closed right now');
    const summary = await this.menu.priceOrder(branch.id, timeZone, dto.items);
    const total = round2(summary.reduce((sum, l) => sum + l.lineTotal, 0));
    if (total < Number(site.minOrder))
      throw new BadRequestException(
        `The smallest order is ₹${Number(site.minOrder)}`,
      );
    const waiting = await this.prisma.onlineOrder.count({
      where: {
        branchId: branch.id,
        contactPhone: dto.contactPhone,
        status: 'PENDING',
      },
    });
    if (waiting >= 3)
      throw new BadRequestException(
        'You already have orders waiting for an answer. Please call the restaurant.',
      );

    const created = await this.prisma.onlineOrder.create({
      data: {
        branchId: branch.id,
        publicToken: randomBytes(18).toString('base64url'),
        isDelivery: dto.isDelivery,
        contactName: dto.contactName,
        contactPhone: dto.contactPhone,
        address: dto.isDelivery ? dto.address : null,
        landmark: dto.isDelivery ? dto.landmark : null,
        notes: dto.notes,
        items: dto.items,
        summary,
        total,
      },
    });
    this.changed(branch.id);
    void this.alerts.ring('online', [created.id]);
    await this.notifications.notifyByPermission(branch.id, 'orders.create', {
      type: 'online-order.created',
      title: `Website order, ₹${total}`,
      body: `${dto.contactName} is waiting for you to accept a ${dto.isDelivery ? 'delivery' : 'pickup'} order`,
      entity: 'OnlineOrder',
      entityId: created.id,
    });
    return { token: created.publicToken };
  }

  async track(token: string) {
    const online = await this.prisma.onlineOrder.findUnique({
      where: { publicToken: token },
      include: {
        branch: {
          select: {
            name: true,
            phone: true,
            address: true,
            upiVpa: true,
            site: { select: { slug: true, theme: true } },
            restaurant: { select: { name: true } },
          },
        },
        order: {
          select: {
            orderNumber: true,
            status: true,
            kots: { select: { status: true } },
            delivery: { select: { status: true } },
          },
        },
      },
    });
    if (!online) throw new NotFoundException('Order not found');
    const { order } = online;
    const kots = order?.kots.filter((k) => k.status !== 'CANCELLED') ?? [];
    const cooked =
      kots.length > 0 &&
      kots.every((k) => k.status === 'READY' || k.status === 'SERVED');
    const delivery = order?.delivery?.status;
    const stage =
      online.status === 'PENDING'
        ? 'WAITING'
        : online.status === 'REJECTED' || order?.status === 'CANCELLED'
          ? 'DECLINED'
          : delivery === 'DELIVERED' ||
              (!online.isDelivery &&
                kots.length > 0 &&
                kots.every((k) => k.status === 'SERVED'))
            ? 'DONE'
            : delivery === 'PICKED_UP'
              ? 'ON_THE_WAY'
              : cooked
                ? 'READY'
                : 'COOKING';
    return {
      stage,
      isDelivery: online.isDelivery,
      orderNumber: order?.orderNumber ?? null,
      contactName: online.contactName,
      summary: online.summary,
      total: Number(online.total),
      paid: order?.status === 'PAID',
      readyAt:
        online.decidedAt && online.readyMinutes
          ? new Date(online.decidedAt.getTime() + online.readyMinutes * 60_000)
          : null,
      rejectReason: online.rejectReason,
      createdAt: online.createdAt,
      restaurantName: online.branch.restaurant.name,
      branchName: online.branch.name,
      address: online.branch.address,
      phone: online.branch.phone,
      upiVpa: online.branch.upiVpa,
      slug: online.branch.site?.slug ?? null,
      theme: online.branch.site?.theme ?? 'evergreen',
    };
  }

  async book(slug: string, dto: SiteBookingDto) {
    const { site, branch, timeZone } = await this.live(slug);
    if (!site.acceptsBookings)
      throw new BadRequestException('Please call to book a table');
    await this.entitlement.assertActiveSubscription(branch.restaurantId);
    const [hour, minute] = dto.time.split(':').map(Number);
    const at = new Date(
      startOfDay(dto.day, timeZone).getTime() + (hour * 60 + minute) * 60_000,
    );
    if (at.getTime() < Date.now() + 15 * 60_000)
      throw new BadRequestException('Choose a later time');
    if (dto.day > addDays(dayKey(new Date(), timeZone), 90))
      throw new BadRequestException('Bookings open 90 days ahead');
    if (!siteOpen(site, at, timeZone))
      throw new BadRequestException('The restaurant is closed at that time');
    const booking = await this.reservations.create(branch.id, {
      customerName: dto.customerName,
      phone: dto.phone,
      guestCount: dto.guestCount,
      reservedAt: at,
      durationMinutes: 90,
      specialRequests: dto.specialRequests ?? undefined,
    });
    await this.notifications.notifyByPermission(
      branch.id,
      'reservations.manage',
      {
        type: 'reservation.created',
        title: `Table for ${dto.guestCount} from the website`,
        body: `${dto.customerName}, ${dto.day} at ${dto.time}`,
        entity: 'Reservation',
        entityId: booking.id,
      },
    );
    return { reservedAt: booking.reservedAt };
  }
}
