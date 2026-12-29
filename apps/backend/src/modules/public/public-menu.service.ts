import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { CartItemDto, GuestCheckInDto } from '@nodedr-restaurant/types';
import { round2 } from '../../common/money';
import { PrismaService } from '../../prisma/prisma.service';
import {
  dayKey,
  minutesOfDay,
  weekdayOf,
  withinHours,
} from '../../common/time';
import { toUiTheme } from '../../common/theme';
import { EntitlementService } from '../../common/services/entitlement.service';

export interface QrTableSessionPayload {
  type: 'table_guest_session' | 'table_qr_session';
  restaurantId: string;
  branchId: string;
  tableId: string;
  qrToken: string;
}

export interface QrGuestSessionPayload {
  type: 'table_guest_session';
  restaurantId: string;
  branchId: string;
  tableId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
}

@Injectable()
export class PublicMenuService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly entitlement: EntitlementService,
    private readonly jwt: JwtService,
  ) {}

  async getPlatformTheme() {
    const row = await this.prisma.platformSetting.findUnique({
      where: { id: 'default' },
    });
    return { theme: toUiTheme(row) };
  }

  async resolveTable(qrToken: string) {
    const table = await this.prisma.table.findUnique({
      where: { qrToken },
      include: {
        floor: { include: { branch: { include: { restaurant: true } } } },
      },
    });
    if (!table) throw new NotFoundException('This QR code is not recognized');
    return table;
  }

  async getMenuByQrToken(qrToken: string) {
    const table = await this.resolveTable(qrToken);
    const branch = table.floor.branch;

    const timeZone = branch.restaurant.timezone || 'Asia/Kolkata';
    const sessionPayload: QrTableSessionPayload = {
      type: 'table_qr_session',
      restaurantId: branch.restaurantId,
      branchId: branch.id,
      tableId: table.id,
      qrToken,
    };

    const tableSessionToken = this.jwt.sign(sessionPayload, {
      expiresIn: '2h',
    });

    const [
      orderingEnabled,
      offersEnabled,
      feedbackEnabled,
      activeOffers,
      popularIds,
    ] = await Promise.all([
      this.entitlement.canUseFeature(branch.restaurantId, 'qr_ordering'),
      this.entitlement.canUseFeature(branch.restaurantId, 'offers'),
      this.entitlement.canUseFeature(branch.restaurantId, 'feedback'),
      this.activeBranchOffers(branch.id, timeZone),
      this.popularDishes(branch.id),
    ]);

    return {
      theme: toUiTheme(branch.restaurant),
      popularIds,
      // Without QR ordering in the plan the page is a browse-only menu.
      orderingEnabled,
      feedbackEnabled,
      restaurantName: branch.restaurant.name,
      logoUrl: branch.restaurant.logoUrl,
      currency: branch.restaurant.currency,
      branchName: branch.name,
      branchAddress: branch.address,
      branchPhone: branch.phone,
      googleReviewUrl: branch.googleReviewUrl,
      upiEnabled: Boolean(branch.upiVpa),
      tableName: table.name ?? `Table ${table.number}`,
      tableId: table.id,
      branchId: branch.id,
      restaurantId: branch.restaurantId,
      tableSessionToken,
      activeOffers: offersEnabled ? activeOffers : [],
      categories: await this.categories(branch.id, timeZone),
    };
  }

  /** What guests really ordered most in the last 30 days, best first. */
  private async popularDishes(branchId: string) {
    const rows = await this.prisma.orderItem.groupBy({
      by: ['menuItemId'],
      where: {
        order: {
          branchId,
          status: 'PAID',
          billedAt: { gte: new Date(Date.now() - 30 * 86_400_000) },
        },
      },
      // By orders, not plates: three naans on one bill are one vote.
      _count: { menuItemId: true },
      orderBy: { _count: { menuItemId: 'desc' } },
      take: 12,
    });
    // A handful of sales is luck, not a favourite.
    return rows
      .filter((r) => r._count.menuItemId >= 5)
      .map((r) => r.menuItemId);
  }

  private normalizePhone(raw: string): { normalized: string; tail10: string } {
    const cleaned = raw.trim().replace(/[\s()-]/g, '');
    const digits = cleaned.replace(/\D/g, '');
    const tail10 = digits.length >= 10 ? digits.slice(-10) : digits;
    return {
      normalized: cleaned.startsWith('+') ? cleaned : tail10 || cleaned,
      tail10,
    };
  }

  async checkInGuest(qrToken: string, dto: GuestCheckInDto) {
    const table = await this.resolveTable(qrToken);
    const branch = table.floor.branch;
    if (dto.tableSessionToken) {
      this.verifyTableSessionToken(dto.tableSessionToken, branch.id, table.id);
    }

    const { normalized, tail10 } = this.normalizePhone(dto.phone);
    const birthdayDate = dto.birthday
      ? new Date(`${dto.birthday}T12:00:00.000Z`)
      : undefined;

    const existing = await this.prisma.customer.findFirst({
      where: {
        branchId: branch.id,
        OR: [
          { phone: normalized },
          ...(tail10.length >= 8 ? [{ phone: { endsWith: tail10 } }] : []),
        ],
      },
    });

    const customer = existing
      ? await this.prisma.customer.update({
          where: { id: existing.id },
          data: {
            name: dto.name.trim(),
            phone: existing.phone ?? normalized,
            ...(birthdayDate ? { birthday: birthdayDate } : {}),
            marketingOptIn: dto.marketingOptIn,
            lastQrCheckInAt: new Date(),
          },
        })
      : await this.prisma.customer.create({
          data: {
            branchId: branch.id,
            name: dto.name.trim(),
            phone: normalized,
            birthday: birthdayDate,
            marketingOptIn: dto.marketingOptIn,
            source: 'QR_TABLE',
            lastQrCheckInAt: new Date(),
          },
        });

    // Attach this checked-in guest to any open order on the table that has no customer yet.
    await this.prisma.order.updateMany({
      where: {
        branchId: branch.id,
        tableId: table.id,
        status: { in: ['OPEN', 'PARTIALLY_PAID'] },
        customerId: null,
      },
      data: {
        customerId: customer.id,
        guestName: customer.name ?? dto.name.trim(),
      },
    });

    const guestPayload: QrGuestSessionPayload = {
      type: 'table_guest_session',
      restaurantId: branch.restaurantId,
      branchId: branch.id,
      tableId: table.id,
      customerId: customer.id,
      customerName: customer.name ?? dto.name.trim(),
      customerPhone: customer.phone ?? normalized,
    };

    const guestSessionToken = this.jwt.sign(guestPayload, {
      expiresIn: '6h',
    });

    return {
      guestSessionToken,
      customer: {
        id: customer.id,
        name: customer.name ?? dto.name.trim(),
        phone: customer.phone ?? normalized,
        birthday: customer.birthday
          ? customer.birthday.toISOString().slice(0, 10)
          : null,
        loyaltyPoints: customer.loyaltyPoints,
        marketingOptIn: customer.marketingOptIn,
      },
    };
  }

  private async activeBranchOffers(branchId: string, timeZone: string) {
    const now = new Date();
    const today = dayKey(now, timeZone);
    const weekday = weekdayOf(today);
    const minute = minutesOfDay(now, timeZone);

    const offers = await this.prisma.offer.findMany({
      where: { branchId, isActive: true },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        code: true,
        name: true,
        type: true,
        value: true,
        minOrder: true,
        maxDiscount: true,
        startsAt: true,
        endsAt: true,
        daysOfWeek: true,
        startTime: true,
        endTime: true,
        usageLimit: true,
        usedCount: true,
      },
    });

    return offers
      .filter((o) => {
        if (o.startsAt && now < o.startsAt) return false;
        if (o.endsAt && now >= o.endsAt) return false;
        if (o.usageLimit !== null && o.usedCount >= o.usageLimit) return false;
        if (o.daysOfWeek.length > 0 && !o.daysOfWeek.includes(weekday))
          return false;
        if (o.startTime && o.endTime) {
          const start =
            Number(o.startTime.slice(0, 2)) * 60 +
            Number(o.startTime.slice(3, 5));
          const end =
            Number(o.endTime.slice(0, 2)) * 60 + Number(o.endTime.slice(3, 5));
          const overnight = end <= start;
          if (
            overnight
              ? minute < start && minute >= end
              : minute < start || minute >= end
          ) {
            return false;
          }
        }
        return true;
      })
      .map((o) => ({
        id: o.id,
        code: o.code,
        name: o.name,
        type: o.type,
        value: Number(o.value),
        minOrder: Number(o.minOrder),
        maxDiscount: o.maxDiscount ? Number(o.maxDiscount) : null,
      }));
  }

  /** What a guest may order right now, whichever public page is asking. */
  async categories(branchId: string, timeZone: string) {
    const categories = await this.prisma.menuCategory.findMany({
      where: { branchId, isActive: true },
      orderBy: { sortOrder: 'asc' },
      include: {
        items: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
          select: {
            id: true,
            name: true,
            description: true,
            imageUrl: true,
            price: true,
            isVeg: true,
            isVegan: true,
            spiceLevel: true,
            allergens: true,
            calories: true,
            prepTimeMinutes: true,
            availableFrom: true,
            availableTo: true,
            modifierGroups: {
              orderBy: { sortOrder: 'asc' },
              select: {
                modifierGroup: {
                  select: {
                    id: true,
                    name: true,
                    minSelect: true,
                    maxSelect: true,
                    isRequired: true,
                    modifiers: {
                      orderBy: { sortOrder: 'asc' },
                      select: {
                        id: true,
                        name: true,
                        priceAdjustment: true,
                        isDefault: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    const now = minutesOfDay(new Date(), timeZone);
    return categories.map((category) => ({
      ...category,
      items: category.items.filter((i) =>
        withinHours(now, i.availableFrom, i.availableTo),
      ),
    }));
  }

  // Staff may bend the menu's rules at the till; a guest's phone may not.
  // Returns the lines as the guest will see them, at today's prices.
  async priceOrder(branchId: string, timeZone: string, items: CartItemDto[]) {
    const menu = await this.prisma.menuItem.findMany({
      where: {
        id: { in: items.map((i) => i.menuItemId) },
        branchId,
        isActive: true,
      },
      include: {
        modifierGroups: {
          include: { modifierGroup: { include: { modifiers: true } } },
        },
      },
    });
    const now = minutesOfDay(new Date(), timeZone);
    const byId = new Map(menu.map((m) => [m.id, m]));
    return items.map((item) => {
      const dish = byId.get(item.menuItemId);
      if (!dish || !withinHours(now, dish.availableFrom, dish.availableTo)) {
        throw new BadRequestException(
          'A dish in your cart is no longer available',
        );
      }
      let matched = 0;
      for (const { modifierGroup: group } of dish.modifierGroups) {
        const chosen = group.modifiers.filter((m) =>
          item.modifierIds.includes(m.id),
        ).length;
        matched += chosen;
        const least = group.isRequired ? Math.max(1, group.minSelect) : 0;
        if (chosen < least || chosen > group.maxSelect) {
          throw new BadRequestException(
            `Check your choice of ${group.name} for ${dish.name}`,
          );
        }
      }
      if (matched !== item.modifierIds.length) {
        throw new BadRequestException(`Check your choices for ${dish.name}`);
      }
      const chosen = dish.modifierGroups
        .flatMap((g) => g.modifierGroup.modifiers)
        .filter((m) => item.modifierIds.includes(m.id));
      const unit = chosen.reduce(
        (sum, m) => sum + Number(m.priceAdjustment),
        Number(dish.price),
      );
      return {
        name: chosen.length
          ? `${dish.name} (${chosen.map((m) => m.name).join(', ')})`
          : dish.name,
        quantity: item.quantity,
        lineTotal: round2(unit * item.quantity),
      };
    });
  }

  /** Orders need an author. A guest has no login, so the outlet's first active person stands in. */
  async houseUserId(branchId: string): Promise<string> {
    const member = await this.prisma.userBranch.findFirst({
      where: { branchId, user: { isActive: true } },
      orderBy: { userId: 'asc' },
    });
    if (!member)
      throw new NotFoundException(
        'This branch has no staff to receive the order',
      );
    return member.userId;
  }

  verifyTableSessionToken(
    token: string,
    expectedBranchId: string,
    expectedTableId: string,
  ): QrTableSessionPayload {
    try {
      const payload = this.jwt.verify<QrTableSessionPayload>(token);

      if (
        payload.type !== 'table_qr_session' ||
        payload.branchId !== expectedBranchId ||
        payload.tableId !== expectedTableId
      ) {
        throw new ForbiddenException(
          'Table session token mismatch or unauthorized for this table',
        );
      }
      return payload;
    } catch (err) {
      if (err instanceof ForbiddenException) throw err;
      throw new ForbiddenException('Invalid or expired table session token');
    }
  }

  verifyGuestSessionToken(
    token: string,
    expectedBranchId: string,
    expectedTableId: string,
  ): QrGuestSessionPayload {
    try {
      const payload = this.jwt.verify<QrGuestSessionPayload>(token);
      if (
        payload.type !== 'table_guest_session' ||
        payload.branchId !== expectedBranchId ||
        payload.tableId !== expectedTableId ||
        !payload.customerId
      ) {
        throw new ForbiddenException('Guest session mismatch for this table');
      }
      return payload;
    } catch (err) {
      if (err instanceof ForbiddenException) throw err;
      throw new ForbiddenException('Invalid or expired guest check-in session');
    }
  }
}
