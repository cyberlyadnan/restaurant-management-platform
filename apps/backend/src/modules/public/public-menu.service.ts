import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { CartItemDto } from '@nodedr-restaurant/types';
import { round2 } from '../../common/money';
import { PrismaService } from '../../prisma/prisma.service';
import { minutesOfDay, withinHours } from '../../common/time';
import { toUiTheme } from '../../common/theme';
import { EntitlementService } from '../../common/services/entitlement.service';

export interface QrTableSessionPayload {
  type: 'table_qr_session';
  restaurantId: string;
  branchId: string;
  tableId: string;
  qrToken: string;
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

    return {
      // Without QR ordering in the plan the page is a browse-only menu.
      orderingEnabled: await this.entitlement.canUseFeature(
        branch.restaurantId,
        'qr_ordering',
      ),
      restaurantName: branch.restaurant.name,
      logoUrl: branch.restaurant.logoUrl,
      branchName: branch.name,
      tableName: table.name ?? `Table ${table.number}`,
      tableId: table.id,
      branchId: branch.id,
      restaurantId: branch.restaurantId,
      tableSessionToken,
      categories: await this.categories(branch.id, timeZone),
    };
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
}
