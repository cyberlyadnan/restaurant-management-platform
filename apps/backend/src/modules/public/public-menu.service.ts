import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service';
import { minutesOfDay, withinHours } from '../../common/time';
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

    const categories = await this.prisma.menuCategory.findMany({
      where: { branchId: branch.id, isActive: true },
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

    const now = minutesOfDay(
      new Date(),
      branch.restaurant.timezone || 'Asia/Kolkata',
    );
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
      categories: categories.map((category) => ({
        ...category,
        items: category.items.filter((i) =>
          withinHours(now, i.availableFrom, i.availableTo),
        ),
      })),
    };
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
