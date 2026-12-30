import { createServer, type Server } from 'node:net';
import type { AddressInfo } from 'node:net';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTenant, type Tenant } from './support/tenant';

const until = async <T>(check: () => Promise<T | null | undefined | false>) => {
  for (let i = 0; i < 60; i++) {
    const value = await check();
    if (value) return value;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error('Timed out waiting');
};

describe('Plan modules (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let big: Tenant;
  let small: Tenant;

  beforeAll(async () => {
    const fixture = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = fixture.createNestApplication();
    app.use(cookieParser());
    app.setGlobalPrefix('api');
    await app.init();
    prisma = app.get(PrismaService);
    big = await createTenant(app, 'enterprise');
    small = await createTenant(app, 'starter');
  });
  afterAll(async () => {
    await app.close();
  });
  const server = () => app.getHttpServer();
  const pay = (t: Tenant, id: string, amount: number, extra: object = {}) =>
    t.post(`orders/${id}/checkout`, { payments: [{ method: 'CASH', amount }], ...extra });

  describe('plans', () => {
    it('locks modules above the plan and says which plan unlocks them', async () => {
      for (const path of ['offers', 'printing', 'expenses', 'insights/leaks', 'feedback', 'deliveries', 'outlets/compare', 'engagement', 'attendance']) {
        const res = await small.get(path).expect(403);
        expect(res.body.code).toBe('FEATURE_LOCKED');
        await big.get(path).expect(200);
      }
      await small.get('reports/sales').expect(200);
      await small.get('dashboard/overview').expect(200);
    });

    it('honours per-restaurant grants and blocks', async () => {
      await prisma.restaurant.update({ where: { id: small.restaurant.id }, data: { featureGrants: ['offers'], featureBlocks: ['reports'] } });
      await small.get('offers').expect(200);
      await small.get('reports/sales').expect(403);
      await prisma.restaurant.update({ where: { id: small.restaurant.id }, data: { featureGrants: [], featureBlocks: [] } });
    });

    it('rejects anonymous callers and other tenants’ branches', async () => {
      await request(server()).get(`/api/v1/offers?branchId=${big.branch.id}`).expect(401);
      await request(server()).get(`/api/v1/reports/sales?branchId=${big.branch.id}`).set('Cookie', small.cookie).expect(403);
      await request(server()).get('/api/v1/reports/sales').set('Cookie', small.cookie).expect(400);
    });
  });

  describe('orders', () => {
    it('gives simultaneous orders different numbers', async () => {
      const made = await Promise.all(Array.from({ length: 6 }, () => big.post('orders', { type: 'TAKEAWAY', items: big.items() }).expect(201)));
      expect(new Set(made.map((r) => r.body.orderNumber)).size).toBe(6);
    });

    it('refuses modifiers of another restaurant', async () => {
      const group = await prisma.modifierGroup.create({ data: { branchId: small.branch.id, name: 'G', modifiers: { create: { name: 'Free', priceAdjustment: -199 } } }, include: { modifiers: true } });
      await big.post('orders', { type: 'TAKEAWAY', items: [{ menuItemId: big.dish.id, quantity: 1, modifierIds: [group.modifiers[0].id] }] }).expect(400);
    });

    it('takes stock off once when a bill is split', async () => {
      const ingredient = await prisma.ingredient.create({ data: { branchId: big.branch.id, name: 'Lentils', unit: 'KG', currentStock: 10, costPerUnit: 5, recipeLines: { create: { menuItemId: big.dish.id, quantity: 1 } } } });
      const { body: order } = await big.post('orders', { type: 'TAKEAWAY', items: big.items(2) }).expect(201);
      await big.post(`orders/${order.id}/payments`, { payment: { method: 'CASH', amount: 100 } }).expect(201);
      await big.post(`orders/${order.id}/payments`, { payment: { method: 'UPI', amount: 300 } }).expect(201);
      const after = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
      const stock = await prisma.ingredient.findUniqueOrThrow({ where: { id: ingredient.id } });
      expect(after.status).toBe('PAID');
      expect(Number(stock.currentStock)).toBe(8);
      await prisma.recipeIngredient.deleteMany({ where: { ingredientId: ingredient.id } });
    });
  });

  it('applies an offer, counts it once and respects its limit', async () => {
    await big.post('offers', { code: 'ten', name: 'Ten percent', type: 'PERCENT', value: 10, usageLimit: 1 }).expect(201);
    await big.post('offers', { code: 'TEN', name: 'Again', type: 'FLAT', value: 10 }).expect(409);
    const check = await big.get('offers/check?code=ten&subtotal=400').expect(200);
    expect(check.body.amount).toBe(40);

    const { body: order } = await big.post('orders', { type: 'TAKEAWAY', items: big.items(2) }).expect(201);
    const paid = await pay(big, order.id, 360, { offerCode: 'TEN' }).expect(201);
    expect(Number(paid.body.totalAmount)).toBe(360);
    await big.get('offers/check?code=TEN&subtotal=400').expect(400);
    const list = await big.get('offers').expect(200);
    expect(list.body[0]).toMatchObject({ usedCount: 1, discountGiven: 40 });
  });

  it('runs a guest visit from QR order to paid bill and feedback', async () => {
    const qr = `/api/v1/public/menu/${big.table.qrToken}`;
    const menu = await request(server()).get(qr).expect(200);
    expect(menu.body.orderingEnabled).toBe(true);
    const locked = await request(server()).get(`/api/v1/public/menu/${small.table.qrToken}`).expect(200);
    expect(locked.body.orderingEnabled).toBe(false);
    await request(server()).post(`/api/v1/public/menu/${small.table.qrToken}/order`).send({ guestName: 'A', items: small.items() }).expect(403);

    const placed = await request(server()).post(`${qr}/order`).send({ guestName: 'Asha', items: big.items(), tableSessionToken: menu.body.tableSessionToken }).expect(201);
    expect(Object.keys(placed.body)).toEqual(['orderNumber']);
    const second = await request(server()).post(`${qr}/order`).send({ guestName: 'Asha', items: big.items() }).expect(201);
    expect(second.body.orderNumber).toBe(placed.body.orderNumber);
    const status = await request(server()).get(`${qr}/status`).expect(200);
    expect(status.body.total).toBe(400);

    await request(server()).post(`${qr}/requests`).send({ type: 'BILL' }).expect(201);
    await request(server()).post(`${qr}/requests`).send({ type: 'BILL' }).expect(201);
    const requests = await big.get('service-requests').expect(200);
    expect(requests.body).toHaveLength(1);

    // Accepted but never marked done: after a while the guest can call again, and it rings again.
    const callId = requests.body[0].id;
    await big.post(`alerts/call/${callId}/accept`).expect(201);
    await prisma.serviceRequest.update({ where: { id: callId }, data: { createdAt: new Date(Date.now() - 60_000) } });
    expect((await request(server()).get(`${qr}/status`).expect(200)).body.requestDetails[0].canAskAgain).toBe(true);
    await request(server()).post(`${qr}/requests`).send({ type: 'BILL' }).expect(201);
    expect((await request(server()).get(`${qr}/status`).expect(200)).body.requestDetails[0]).toMatchObject({ canAskAgain: false, acceptedByName: null });
    expect((await big.get('alerts').expect(200)).body).toEqual(expect.arrayContaining([expect.objectContaining({ kind: 'call', id: callId })]));
    expect((await big.get('service-requests').expect(200)).body).toHaveLength(1);
    await big.post(`service-requests/${requests.body[0].id}/resolve`).expect(201);

    const order = await prisma.order.findFirstOrThrow({ where: { branchId: big.branch.id, orderNumber: placed.body.orderNumber } });
    const { body: link } = await big.post(`orders/${order.id}/share`).expect(201);
    const bill = `/api/v1/public/bills/${link.path.split('/').pop()}`;
    const open = await request(server()).get(bill).expect(200);
    expect(open.body).toMatchObject({ due: 400, feedbackEnabled: true });
    expect(open.body.upiLink).toContain('am=400.00');
    await pay(big, order.id, 400).expect(201);
    const settled = await request(server()).get(bill).expect(200);
    expect(settled.body).toMatchObject({ due: 0, upiLink: null });
    await request(server()).post(`${bill}/feedback`).send({ rating: 2, comment: 'Slow' }).expect(201);
    await request(server()).post(`${bill}/feedback`).send({ rating: 5 }).expect(409);
    const overview = await big.get('feedback').expect(200);
    expect(overview.body).toMatchObject({ count: 1, average: 2, needsReply: 1 });
  });

  describe('printing', () => {
    let printer: Server;
    let received: Buffer[];
    beforeAll(async () => {
      received = [];
      printer = createServer((socket) => {
        const chunks: Buffer[] = [];
        socket.on('data', (c) => chunks.push(c));
        socket.on('end', () => { received.push(Buffer.concat(chunks)); socket.end(); });
      });
      await new Promise<void>((r) => printer.listen(0, r));
    });
    afterAll(() => new Promise((r) => printer.close(r)));

    it('prints kitchen tickets and bills by itself', async () => {
      const { port } = printer.address() as AddressInfo;
      await big.post('printing/printers', { name: 'Bad', connection: 'NETWORK', host: '8.8.8.8' }).expect(400);
      const { body: p } = await big.post('printing/printers', { name: 'Counter', connection: 'NETWORK', host: '127.0.0.1', port, openDrawer: true }).expect(201);
      const { body: order } = await big.post('orders', { type: 'TAKEAWAY', items: big.items() }).expect(201);
      await until(async () => received.length === 1);
      expect(received[0].toString('latin1')).toContain('1 x Dal');
      await pay(big, order.id, 200).expect(201);
      await until(async () => received.length === 2);
      const slip = received[1];
      expect(slip.toString('latin1')).toContain(order.orderNumber);
      expect(slip.includes(Buffer.from([0x1b, 0x70, 0x00]))).toBe(true); // cash opens the drawer
      await until(async () => (await prisma.printJob.count({ where: { printerId: p.id, status: 'DONE' } })) === 2);
      await big.del(`printing/printers/${p.id}`).expect(200);
    });

    it('hands jobs to an on-site agent exactly once', async () => {
      const { body: agent } = await big.post('printing/agents', { name: 'Till PC' }).expect(201);
      const { body: p } = await big.post('printing/printers', { name: 'Kitchen', connection: 'AGENT', host: '192.168.1.50' }).expect(201);
      await big.post(`printing/printers/${p.id}/test`).expect(201);
      const claim = () => request(server()).post('/api/v1/print-agent/claim').set('Authorization', `Bearer ${agent.token}`);
      const [a, b] = await Promise.all([claim(), claim()]);
      const jobs = [...a.body.jobs, ...b.body.jobs];
      expect(jobs).toHaveLength(1);
      await request(server()).post(`/api/v1/print-agent/jobs/${jobs[0].id}/result`).set('Authorization', `Bearer ${agent.token}`).send({}).expect(201);
      const overview = await big.get('printing').expect(200);
      expect(overview.body.jobs[0].status).toBe('DONE');
      await request(server()).post('/api/v1/print-agent/claim').set('Authorization', 'Bearer rpa_wrong').expect(401);
      await big.del(`printing/printers/${p.id}`).expect(200);
    });
  });

  it('moves a delivery only along its real path', async () => {
    const { body: d } = await big.post('deliveries', { items: big.items(), contactName: 'Ravi', contactPhone: '9000000000', address: '1 Main Road' }).expect(201);
    await big.patch(`deliveries/${d.id}`, { status: 'DELIVERED' }).expect(400);
    await big.patch(`deliveries/${d.id}`, { status: 'ASSIGNED' }).expect(400);
    const assigned = await big.patch(`deliveries/${d.id}`, { riderId: big.user.id }).expect(200);
    expect(assigned.body.status).toBe('ASSIGNED');
    await big.patch(`deliveries/${d.id}`, { status: 'PICKED_UP' }).expect(200);
    await big.patch(`deliveries/${d.id}`, { status: 'DELIVERED' }).expect(200);
  });

  it('clocks staff in and out with their own PIN', async () => {
    await big.post('attendance/clock', { userId: big.user.id, pin: '0000' }).expect(401);
    expect((await big.post('attendance/clock', { userId: big.user.id, pin: '4321' }).expect(201)).body.clockedIn).toBe(true);
    expect((await big.post('attendance/clock', { userId: big.user.id, pin: '4321' }).expect(201)).body.clockedIn).toBe(false);
  });

  it('reports add up to the payments taken', async () => {
    const { body } = await big.get('reports/sales').expect(200);
    const sum = (rows: { amount?: number; revenue?: number }[]) => rows.reduce((s, r) => s + (r.amount ?? r.revenue ?? 0), 0);
    expect(body.totals.collected).toBeGreaterThan(0);
    expect(sum(body.payments)).toBeCloseTo(body.totals.collected, 2);
    expect(sum(body.days)).toBeCloseTo(body.totals.collected, 2);
    expect(sum(body.types)).toBeCloseTo(body.totals.collected, 2);
    expect(body.taxes.reduce((s: number, t: { tax: number }) => s + t.tax, 0)).toBeCloseTo(body.totals.tax, 1);
    const csv = await big.get('reports/export?type=orders').expect(200);
    expect(csv.headers['content-type']).toContain('text/csv');
    expect(csv.text.trim().split('\r\n')).toHaveLength(body.totals.orders + 1);
  });

  it('unlocks an upgrade only after the platform confirms the payment', async () => {
    const target = await prisma.plan.upsert({ where: { slug: 'test-buy' }, update: { isActive: true }, create: { slug: 'test-buy', name: 'Buy', monthlyPrice: 500, yearlyPrice: 5000, features: ['offers', 'reports'] } });
    const upgraded = await small.post('restaurant/billing/upgrade', { planSlug: 'test-buy', billingPeriod: 'YEARLY' }).expect(201);
    expect(upgraded.body.pendingUpgrade).toMatchObject({ planName: 'Buy', amount: 5000 });
    expect(upgraded.body.subscription.planSlug).toBe('test-starter');
    await small.get('offers').expect(403);

    const make = async (role: 'SUPER_ADMIN' | 'PLATFORM_SUPPORT') => {
      const email = `${role}-${big.branch.id}@test.dev`.toLowerCase();
      await prisma.platformUser.create({ data: { name: role, email, passwordHash: await bcrypt.hash('secret123', 4), role } });
      const res = await request(server()).post('/api/v1/platform/auth/login').send({ email, password: 'secret123' }).expect(201);
      return `platform_session=${res.body.token}`;
    };
    const [admin, support] = [await make('SUPER_ADMIN'), await make('PLATFORM_SUPPORT')];
    const url = `/api/v1/platform/subscriptions/${upgraded.body.pendingUpgrade.id}/approve`;
    await request(server()).post(url).set('Cookie', small.cookie).send({ method: 'MANUAL_UPI' }).expect(401);
    await request(server()).post(url).set('Cookie', support).send({ method: 'MANUAL_UPI' }).expect(403);
    await request(server()).post(url).set('Cookie', admin).send({ method: 'MANUAL_UPI', reference: 'UTR1' }).expect(201);
    await request(server()).post(url).set('Cookie', admin).send({ method: 'MANUAL_UPI' }).expect(409);
    await small.get('offers').expect(200);
    const after = await small.get('restaurant/billing').expect(200);
    expect(after.body.pendingUpgrade).toBeNull();
    expect(after.body.invoices[0].status).toBe('PAID');
    await prisma.plan.update({ where: { id: target.id }, data: { isActive: false } });

    const ticket = await small.post('support/tickets', { subject: 'Help me', body: 'Printer trouble' }).expect(201);
    await big.post(`support/tickets/${ticket.body.id}/replies`, { body: 'peek' }).expect(404);
    const reply = await request(server()).post(`/api/v1/platform/tickets/${ticket.body.id}/replies`).set('Cookie', support).send({ body: 'On it' }).expect(201);
    expect(reply.body.status).toBe('WAITING_ON_CUSTOMER');
  });

  it('lets a lapsed restaurant renew and ask for help, and nothing else', async () => {
    const t = await createTenant(app, 'starter');
    await prisma.subscription.updateMany({ where: { restaurantId: t.restaurant.id }, data: { endDate: new Date(Date.now() - 1000) } });
    await t.post('orders', { type: 'TAKEAWAY', items: t.items() }).expect(403);
    await t.get('reports/sales').expect(200);
    await t.post('support/tickets', { subject: 'Renew', body: 'Please renew us' }).expect(201);
  });

  it('gives native apps a token and keeps it from browsers', async () => {
    await prisma.user.update({ where: { id: big.user.id }, data: { passwordHash: await bcrypt.hash('Secret123!', 4) } });
    const login = () => request(server()).post('/api/v1/auth/login').send({ email: big.user.email, password: 'Secret123!' });
    expect((await login().expect(201)).body.token).toBeUndefined();
    const { token } = (await login().set('X-Client', 'native').expect(201)).body;
    await request(server()).get('/api/v1/entitlements').set('Authorization', `Bearer ${token}`).expect(200);
  });
});
