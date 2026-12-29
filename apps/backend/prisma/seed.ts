import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import {
  DEFAULT_ROLE_PERMISSIONS,
  featuresForTier,
  PERMISSIONS,
  STAFF_ROLES,
  type PlanTier,
  type StaffRole,
} from '@nodedr-restaurant/types';
import { seedDemoBranch } from './demo-data';
import { seedDemoExtras, seedDemoFloorCalls, type DemoExtras } from './demo-extras';

// Nothing here may import from ../src: the runtime image ships only dist and
// prisma, and this script runs there through `npx ts-node prisma/seed.ts`.

const prisma = new PrismaClient();
const DAY = 86_400_000;

const PLANS: {
  slug: PlanTier; name: string; description: string; monthly: number; quarterly: number; half: number; yearly: number; trialDays: number; popular?: boolean; branches: number; users: number; tables: number; products: number;
}[] = [
  { slug: 'starter', name: 'Starter', description: 'Billing, tables and kitchen screens for a single outlet', monthly: 1499, quarterly: 3999, half: 7499, yearly: 13499, trialDays: 14, branches: 1, users: 5, tables: 15, products: 150 },
  { slug: 'professional', name: 'Professional', description: 'QR ordering, printers, stock and guest loyalty for a growing restaurant', monthly: 2999, quarterly: 7999, half: 14999, yearly: 26999, trialDays: 14, popular: true, branches: 3, users: 20, tables: 60, products: 600 },
  { slug: 'premium', name: 'Premium', description: 'Forecasts, Leak Guard, menu profit and delivery for owners who run on numbers', monthly: 4499, quarterly: 11999, half: 22499, yearly: 40499, trialDays: 14, branches: 6, users: 50, tables: 150, products: 1500 },
  { slug: 'enterprise', name: 'Enterprise', description: 'Outlet comparison, central purchasing, custom roles and API access for chains', monthly: 5999, quarterly: 15999, half: 29999, yearly: 53999, trialDays: 30, branches: 20, users: 100, tables: 300, products: 5000 },
];

const STAFF: { login: string; name: string; role: StaffRole }[] = [
  { login: 'owner', name: 'Demo Owner', role: 'OWNER' },
  { login: 'waiter', name: 'Demo Waiter', role: 'WAITER' },
  { login: 'chef', name: 'Demo Chef', role: 'CHEF' },
  { login: 'kitchen', name: 'Demo Kitchen Staff', role: 'KITCHEN_STAFF' },
  { login: 'cashier', name: 'Demo Cashier', role: 'CASHIER' },
  { login: 'manager', name: 'Demo Manager', role: 'RESTAURANT_MANAGER' },
  { login: 'rider', name: 'Demo Rider', role: 'DELIVERY_STAFF' },
  { login: 'waiter2', name: 'Asha Waiter', role: 'WAITER' },
];

// One restaurant per plan, so a salesperson can log in and show exactly what
// each plan looks like. `prefix` doubles as the id of the restaurant.
const TENANTS: { key: string; name: string; plan: PlanTier; emailPrefix: string; branches: { key: string; name: string; address: string; days: number; ordersPerDay: number; tables: number; dishes?: number }[] }[] = [
  { key: 'demo', name: 'Saffron Table', plan: 'enterprise', emailPrefix: '', branches: [
    { key: 'demo', name: 'Main Branch', address: '12 Church Street, Bengaluru', days: 75, ordersPerDay: 40, tables: 14 },
    { key: 'demo2', name: 'Lakeside', address: '4 Lake View Road, Bengaluru', days: 45, ordersPerDay: 24, tables: 10, dishes: 24 },
  ] },
  { key: 'demo-premium', name: 'Copper Tawa', plan: 'premium', emailPrefix: 'premium.', branches: [{ key: 'dprem', name: 'Main Branch', address: '88 Hill Road, Mumbai', days: 30, ordersPerDay: 22, tables: 12 }] },
  { key: 'demo-pro', name: 'The Curry Leaf', plan: 'professional', emailPrefix: 'pro.', branches: [{ key: 'dpro', name: 'Main Branch', address: '31 Park Lane, Pune', days: 21, ordersPerDay: 16, tables: 10, dishes: 24 }] },
  { key: 'demo-starter', name: 'Chai & Co.', plan: 'starter', emailPrefix: 'starter.', branches: [{ key: 'dstart', name: 'Main Branch', address: '7 Station Road, Jaipur', days: 14, ordersPerDay: 14, tables: 8, dishes: 16 }] },
];

// Websites and state codes for the plans that include them.
const SITES: Record<string, Pick<DemoExtras, 'site' | 'stateCode'>> = {
  demo: { stateCode: '29', site: { slug: 'saffron-table', theme: 'saffron', headline: 'North Indian cooking, slow and over charcoal', about: 'We opened on Church Street with one tandoor and a pot of dal that never leaves the fire. The dal still cooks overnight, the breads are still rolled to order, and there is always a table for a family of ten.', deliveryNote: 'We deliver within 5 km of Church Street' } },
  demo2: { stateCode: '29', site: { slug: 'saffron-table-lakeside', theme: 'evergreen', headline: 'The same kitchen, now by the lake', about: 'Our second home has open windows, a longer evening menu and the kebabs you know from Church Street.', deliveryNote: 'We deliver around the lake, up to 4 km' } },
  dprem: { stateCode: '27', site: { slug: 'copper-tawa', theme: 'terracotta', headline: 'Tawa, tandoor and a good long lunch', about: 'A neighbourhood kitchen on Hill Road. Come for the biryani on Sundays and stay for the kulfi.', deliveryNote: 'Free delivery between Hill Road and the station' } },
};

async function main() {
  console.log('Permissions...');
  for (const permission of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { key: permission.key },
      update: { label: permission.label, category: permission.category },
      create: permission,
    });
  }
  const permissionId = new Map((await prisma.permission.findMany()).map((p) => [p.key, p.id]));

  console.log('Plans...');
  const planBySlug = new Map<PlanTier, { id: string; yearly: number }>();
  for (const [i, p] of PLANS.entries()) {
    const existing = await prisma.plan.findUnique({ where: { slug: p.slug } });
    // Prices and limits belong to whoever edits them in the platform console.
    // A re-run only adds features that newer versions brought to the tier.
    const plan = existing
      ? await prisma.plan.update({ where: { id: existing.id }, data: { sortOrder: i + 1, features: [...new Set([...existing.features, ...featuresForTier(p.slug)])] } })
      : await prisma.plan.create({
          data: {
            slug: p.slug, name: p.name, description: p.description, monthlyPrice: p.monthly, quarterlyPrice: p.quarterly, halfYearlyPrice: p.half, yearlyPrice: p.yearly,
            trialDays: p.trialDays, isPopular: p.popular ?? false, sortOrder: i + 1, maxBranches: p.branches, maxUsers: p.users, maxTables: p.tables, maxProducts: p.products, features: featuresForTier(p.slug),
          },
        });
    planBySlug.set(p.slug, { id: plan.id, yearly: Number(plan.yearlyPrice) });
  }

  // Production needs an explicit password for the console.
  const adminPassword = process.env.PLATFORM_ADMIN_PASSWORD || (process.env.NODE_ENV === 'production' ? null : 'admin123456');
  let adminId: string | null = null;
  for (const email of [process.env.PLATFORM_ADMIN_EMAIL || 'admin@orderrestro.com']) {
    const existing = await prisma.platformUser.findUnique({ where: { email } });
    if (existing) adminId = existing.id;
    else if (adminPassword) {
      const created = await prisma.platformUser.create({ data: { name: 'Platform Super Admin', email, passwordHash: await bcrypt.hash(adminPassword, 12), role: 'SUPER_ADMIN' } });
      adminId = created.id;
    } else {
      console.warn('No platform admin created. Set PLATFORM_ADMIN_EMAIL and PLATFORM_ADMIN_PASSWORD, then run the seed again.');
    }
  }

  // Demo logins share one published password, so a live server gets them only
  // when asked.
  const demo = process.env.NODE_ENV !== 'production' || process.env.SEED_DEMO === '1';
  const passwordHash = await bcrypt.hash('Password123!', 12);
  const pinHash = await bcrypt.hash('1234', 12);

  for (const [t, tenant] of (demo ? TENANTS : []).entries()) {
    const restaurantId = tenant.key === 'demo' ? 'demo-restaurant' : tenant.key;
    console.log(`Demo restaurant "${tenant.name}" (${tenant.plan})...`);
    await prisma.restaurant.upsert({
      where: { id: restaurantId },
      update: {},
      create: { id: restaurantId, name: tenant.name, currency: 'INR', ownerName: 'Demo Owner', ownerEmail: `${tenant.emailPrefix}owner@demo.local` },
    });

    const roleId = new Map<StaffRole, string>();
    for (const name of STAFF_ROLES) {
      const role = await prisma.role.upsert({
        where: { restaurantId_name: { restaurantId, name } },
        update: {},
        create: { restaurantId, name, label: name.replace(/_/g, ' ') },
      });
      roleId.set(name, role.id);
      await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
      await prisma.rolePermission.createMany({
        data: DEFAULT_ROLE_PERMISSIONS[name].flatMap((key) => {
          const id = permissionId.get(key);
          return id ? [{ roleId: role.id, permissionId: id }] : [];
        }),
      });
    }

    const userId = new Map<string, string>();
    for (const s of tenant.plan === 'starter' ? STAFF.slice(0, 5) : STAFF) {
      const email = `${tenant.emailPrefix}${s.login}@demo.local`;
      const user = await prisma.user.upsert({
        where: { restaurantId_email: { restaurantId, email } },
        update: {},
        create: { restaurantId, roleId: roleId.get(s.role)!, name: s.name, email, passwordHash, pinHash },
      });
      userId.set(s.login, user.id);
    }
    const ids = [...userId.values()];

    if ((await prisma.subscription.count({ where: { restaurantId } })) === 0) {
      const plan = planBySlug.get(tenant.plan)!;
      const start = new Date(Date.now() - (20 + t * 34) * DAY);
      const sub = await prisma.subscription.create({
        data: { restaurantId, planId: plan.id, status: 'ACTIVE', billingPeriod: 'YEARLY', amount: plan.yearly, startDate: start, endDate: new Date(start.getTime() + 365 * DAY) },
      });
      const payment = await prisma.subscriptionPayment.create({
        data: { restaurantId, subscriptionId: sub.id, amount: plan.yearly, method: 'MANUAL_UPI', reference: `DEMO-${t + 1}`, paymentDate: start, recordedById: adminId },
      });
      await prisma.subscriptionInvoice.create({
        data: { invoiceNumber: `DEMO-INV-${t + 1}`, restaurantId, subscriptionId: sub.id, paymentId: payment.id, subtotal: plan.yearly, totalAmount: plan.yearly, status: 'PAID', issueDate: start, paidAt: start, billingPeriodStart: start, billingPeriodEnd: sub.endDate },
      });
    }

    for (const b of tenant.branches) {
      const branchId = b.key === 'demo' ? 'demo-branch' : `${b.key}-branch`;
      await prisma.branch.upsert({ where: { id: branchId }, update: {}, create: { id: branchId, restaurantId, name: b.name, address: b.address, phone: '080 0000 0000' } });
      await prisma.userBranch.createMany({ data: ids.map((id) => ({ userId: id, branchId })), skipDuplicates: true });
      const isNew = (await prisma.order.count({ where: { branchId } })) === 0;
      const waiters = ['waiter', 'waiter2'].flatMap((k) => userId.get(k) ?? []);
      if (isNew) {
        const orders = await seedDemoBranch(prisma, {
          prefix: b.key, branchId, days: b.days, ordersPerDay: b.ordersPerDay, dishes: b.dishes, tables: b.tables, full: tenant.plan !== 'starter',
          staff: { managerId: userId.get('manager') ?? userId.get('owner')!, cashierId: userId.get('cashier')!, waiters, riders: [userId.get('rider')].filter((x): x is string => Boolean(x)), all: ids },
        });
        console.log(`  ${b.name}: ${orders} past orders`);
      }
      if (tenant.plan !== 'starter') await seedDemoFloorCalls(prisma, b.key, branchId);
      if (SITES[b.key]) {
        await seedDemoExtras(prisma, { ...SITES[b.key], prefix: b.key, branchId, staff: { managerId: userId.get('manager') ?? userId.get('owner')!, cashierId: userId.get('cashier')! } });
      }
    }
  }

  if (demo && (await prisma.supportTicket.count()) === 0) {
    await prisma.supportTicket.create({
      data: { restaurantId: 'demo-pro', subject: 'Kitchen printer prints twice', priority: 'HIGH', messages: { create: { fromStaff: false, authorName: 'Demo Owner', body: 'Since this morning every kitchen ticket comes out twice on the tandoor printer.' } } },
    });
    await prisma.platformAnnouncement.create({ data: { title: 'New: Leak Guard', body: 'See discounts, cancelled dishes and cash gaps on one page. Included from the Premium plan.', level: 'INFO' } });
  }

  console.log('Restaurants without a subscription...');
  const pro = planBySlug.get('professional')!;
  for (const r of await prisma.restaurant.findMany({ where: { subscriptions: { none: {} } } })) {
    await prisma.subscription.create({
      data: { restaurantId: r.id, planId: pro.id, status: 'ACTIVE', billingPeriod: 'YEARLY', amount: 0, currency: r.currency, endDate: new Date(Date.now() + 365 * DAY), notes: 'Complimentary subscription for an existing restaurant' },
    });
    console.log(`  ${r.name}: Professional`);
  }

  console.log('Seed complete.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
