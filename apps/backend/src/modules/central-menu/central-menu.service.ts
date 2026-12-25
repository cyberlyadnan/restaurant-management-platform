import { BadRequestException, Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { PublishMenuDto } from '@nodedr-restaurant/types';
import { AuditService } from '../../audit/audit.service';
import { BranchAccessService } from '../../common/services/branch-access.service';
import { EntitlementService } from '../../common/services/entitlement.service';
import { PrismaService } from '../../prisma/prisma.service';
import { RealtimeGateway } from '../../realtime/realtime.gateway';

const DISH = {
  category: true,
  station: { select: { name: true } },
  modifierGroups: {
    orderBy: { sortOrder: 'asc' },
    include: { modifierGroup: { include: { modifiers: true } } },
  },
} satisfies Prisma.MenuItemInclude;
type Dish = Prisma.MenuItemGetPayload<{ include: typeof DISH }>;

/** Outlets keep separate menus, so the same dish is recognised by its name. */
const key = (name: string) => name.trim().toLowerCase().replace(/\s+/g, ' ');

const details = (d: Dish) => ({
  description: d.description,
  imageUrl: d.imageUrl,
  taxRatePercent: d.taxRatePercent,
  prepTimeMinutes: d.prepTimeMinutes,
  calories: d.calories,
  isVeg: d.isVeg,
  isVegan: d.isVegan,
  isJain: d.isJain,
  isHalal: d.isHalal,
  isGlutenFree: d.isGlutenFree,
  spiceLevel: d.spiceLevel,
  allergens: d.allergens,
});

@Injectable()
export class CentralMenuService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: BranchAccessService,
    private readonly entitlement: EntitlementService,
    private readonly audit: AuditService,
    private readonly realtime: RealtimeGateway,
  ) {}

  async compare(restaurantId: string, userId: string, branchId: string) {
    const siblings = await this.prisma.branch.findMany({
      where: { restaurantId, isActive: true, id: { not: branchId } },
      orderBy: { name: 'asc' },
      select: { id: true, name: true },
    });
    const allowed = await Promise.all(
      siblings.map((b) =>
        this.access.assertAccess(restaurantId, b.id, userId).then(
          () => true,
          () => false,
        ),
      ),
    );
    const outlets = siblings.filter((_, i) => allowed[i]);
    const [dishes, theirs] = await Promise.all([
      this.prisma.menuItem.findMany({
        where: { branchId, isActive: true, isCombo: false },
        orderBy: [{ category: { sortOrder: 'asc' } }, { sortOrder: 'asc' }],
        select: {
          id: true,
          name: true,
          price: true,
          isVeg: true,
          category: { select: { name: true } },
        },
      }),
      this.prisma.menuItem.findMany({
        where: { branchId: { in: outlets.map((o) => o.id) } },
        select: { branchId: true, name: true, price: true, isActive: true },
      }),
    ]);
    const found = new Map(
      theirs.map((t) => [`${t.branchId}|${key(t.name)}`, t]),
    );
    return {
      outlets,
      dishes: dishes.map((d) => ({
        id: d.id,
        name: d.name,
        category: d.category.name,
        isVeg: d.isVeg,
        price: Number(d.price),
        outlets: Object.fromEntries(
          outlets.map((o) => {
            const match = found.get(`${o.id}|${key(d.name)}`);
            return [
              o.id,
              match
                ? { price: Number(match.price), isActive: match.isActive }
                : null,
            ];
          }),
        ),
      })),
    };
  }

  async publish(
    restaurantId: string,
    userId: string,
    branchId: string,
    dto: PublishMenuDto,
  ) {
    const targets = [...new Set(dto.branchIds)].filter((id) => id !== branchId);
    if (targets.length === 0)
      throw new BadRequestException('Choose at least one other outlet');
    for (const id of targets)
      await this.access.assertAccess(restaurantId, id, userId);
    const dishes = await this.prisma.menuItem.findMany({
      where: { id: { in: dto.menuItemIds }, branchId, isCombo: false },
      include: DISH,
    });
    if (dishes.length === 0)
      throw new BadRequestException('Choose at least one dish');

    let added = 0;
    let updated = 0;
    // One dish at a time: publishing again after a failure simply continues.
    for (const target of targets) {
      const existing = new Map(
        (
          await this.prisma.menuItem.findMany({
            where: { branchId: target },
            select: { id: true, name: true },
          })
        ).map((m) => [key(m.name), m.id]),
      );
      for (const dish of dishes) {
        const id = existing.get(key(dish.name));
        if (id) {
          await this.prisma.menuItem.update({
            where: { id },
            data: {
              ...details(dish),
              ...(dto.prices ? { price: dish.price } : {}),
            },
          });
          updated++;
        } else {
          await this.entitlement.assertLimit(restaurantId, 'products');
          await this.prisma.$transaction((tx) => this.copy(tx, dish, target));
          added++;
        }
      }
      this.realtime.emitToBranch(target, 'data.changed', { key: 'menu' });
    }
    await this.audit.record({
      userId,
      action: 'menu.published',
      entity: 'Branch',
      entityId: branchId,
      metadata: {
        dishes: dishes.length,
        outlets: targets.length,
        added,
        updated,
      },
    });
    return { added, updated };
  }

  private async copy(tx: Prisma.TransactionClient, dish: Dish, target: string) {
    const category =
      (await tx.menuCategory.findFirst({
        where: {
          branchId: target,
          name: { equals: dish.category.name, mode: 'insensitive' },
        },
      })) ??
      (await tx.menuCategory.create({
        data: {
          branchId: target,
          name: dish.category.name,
          sortOrder: dish.category.sortOrder,
        },
      }));
    const station = dish.station
      ? await tx.kitchenStation.findFirst({
          where: {
            branchId: target,
            name: { equals: dish.station.name, mode: 'insensitive' },
          },
        })
      : null;
    const groupIds: string[] = [];
    for (const { modifierGroup: group } of dish.modifierGroups) {
      const same = await tx.modifierGroup.findFirst({
        where: {
          branchId: target,
          name: { equals: group.name, mode: 'insensitive' },
        },
      });
      groupIds.push(
        same?.id ??
          (
            await tx.modifierGroup.create({
              data: {
                branchId: target,
                name: group.name,
                minSelect: group.minSelect,
                maxSelect: group.maxSelect,
                isRequired: group.isRequired,
                modifiers: {
                  create: group.modifiers.map((m) => ({
                    name: m.name,
                    priceAdjustment: m.priceAdjustment,
                    taxRatePercent: m.taxRatePercent,
                    kitchenNote: m.kitchenNote,
                    isDefault: m.isDefault,
                    sortOrder: m.sortOrder,
                  })),
                },
              },
            })
          ).id,
      );
    }
    await tx.menuItem.create({
      data: {
        ...details(dish),
        branchId: target,
        categoryId: category.id,
        stationId: station?.id ?? null,
        name: dish.name,
        sku: dish.sku,
        price: dish.price,
        costPrice: dish.costPrice,
        availableFrom: dish.availableFrom,
        availableTo: dish.availableTo,
        sortOrder: dish.sortOrder,
        modifierGroups: {
          create: [...new Set(groupIds)].map((modifierGroupId, sortOrder) => ({
            modifierGroupId,
            sortOrder,
          })),
        },
      },
    });
  }
}
