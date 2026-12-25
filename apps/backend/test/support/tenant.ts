import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import request from 'supertest';
import { featuresForTier, PERMISSIONS, type PlanTier } from '@nodedr-restaurant/types';
import { PrismaService } from '../../src/prisma/prisma.service';

let counter = 0;

/** A restaurant on the given plan with one table, one dish and an all-powerful owner. */
export async function createTenant(app: INestApplication, tier: PlanTier) {
  const prisma = app.get(PrismaService);
  const tag = `t${Date.now().toString(36)}${process.pid}${counter++}`;
  const plan = await prisma.plan.upsert({
    where: { slug: `test-${tier}` },
    update: { features: featuresForTier(tier) },
    create: { slug: `test-${tier}`, name: `Test ${tier}`, monthlyPrice: 100, yearlyPrice: 1000, isActive: false, maxBranches: 9, maxUsers: 99, maxTables: 99, maxProducts: 99, features: featuresForTier(tier) },
  });
  for (const p of PERMISSIONS) await prisma.permission.upsert({ where: { key: p.key }, update: {}, create: p });
  const permissions = await prisma.permission.findMany();
  const restaurant = await prisma.restaurant.create({
    data: { name: `Test ${tag}`, subscriptions: { create: { planId: plan.id, status: 'ACTIVE', amount: 100, endDate: new Date(Date.now() + 30 * 86_400_000) } } },
  });
  const branch = await prisma.branch.create({ data: { restaurantId: restaurant.id, name: 'Main', upiVpa: 'test@upi' } });
  const role = await prisma.role.create({
    data: { restaurantId: restaurant.id, name: 'OWNER', label: 'Owner', permissions: { create: permissions.map((p) => ({ permissionId: p.id })) } },
  });
  const user = await prisma.user.create({
    data: { restaurantId: restaurant.id, roleId: role.id, name: 'Owner', email: `${tag}@test.local`, passwordHash: 'x', pinHash: await bcrypt.hash('4321', 4), branches: { create: { branchId: branch.id } } },
  });
  const floor = await prisma.floor.create({ data: { branchId: branch.id, name: 'F' } });
  const table = await prisma.table.create({ data: { floorId: floor.id, number: '1', qrToken: `qr-${tag}` } });
  const category = await prisma.menuCategory.create({ data: { branchId: branch.id, name: 'C' } });
  const dish = await prisma.menuItem.create({ data: { branchId: branch.id, categoryId: category.id, name: 'Dal', price: 200, costPrice: 50, taxRatePercent: 5 } });
  const cookie = `nodedr_session=${await app.get(JwtService).signAsync({ sub: user.id, restaurantId: restaurant.id })}`;

  const call = (method: 'get' | 'post' | 'put' | 'patch' | 'delete') => (path: string, body?: object) => {
    const url = `/api/v1/${path}${path.includes('?') ? '&' : '?'}branchId=${branch.id}`;
    const req = request(app.getHttpServer())[method](url).set('Cookie', cookie);
    return body ? req.send(body) : req;
  };
  return {
    restaurant, branch, user, table, dish, cookie,
    get: call('get'), post: call('post'), put: call('put'), patch: call('patch'), del: call('delete'),
    items: (quantity = 1) => [{ menuItemId: dish.id, quantity, modifierIds: [] }],
    cleanup: () => prisma.restaurant.delete({ where: { id: restaurant.id } }).catch(() => undefined),
  };
}
export type Tenant = Awaited<ReturnType<typeof createTenant>>;
