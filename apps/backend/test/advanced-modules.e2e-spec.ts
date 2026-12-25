import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTenant, type Tenant } from './support/tenant';

const isoDay = (offset = 0) => {
  const now = new Date(Date.now() + 5.5 * 3_600_000 + offset * 86_400_000);
  return now.toISOString().slice(0, 10);
};

describe('Advanced modules (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let t: Tenant;
  let pro: Tenant;

  beforeAll(async () => {
    const fixture = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = fixture.createNestApplication();
    app.use(cookieParser());
    app.setGlobalPrefix('api');
    await app.init();
    prisma = app.get(PrismaService);
    t = await createTenant(app, 'enterprise');
    pro = await createTenant(app, 'professional');
  });
  afterAll(() => app.close());

  const open = (method: 'get' | 'post', path: string, body?: object) => {
    const req = request(app.getHttpServer())[method](`/api/v1/public/${path}`);
    return body ? req.send(body) : req;
  };
  const order = async (quantity = 1, extra: object = {}) =>
    (await t.post('orders', { type: 'TAKEAWAY', items: t.items(quantity), ...extra }).expect(201)).body;

  it('locks each module to its plan', async () => {
    await pro.get('captain').expect(200);
    await pro.get(`tax-filing?month=${isoDay().slice(0, 7)}`).expect(200);
    for (const path of ['storefront', 'online-orders', 'house-accounts', 'memberships', 'events', 'stock-counts', `roster?from=${isoDay()}`, 'food-safety', 'stock-transfers', 'central-menu']) {
      const res = await pro.get(path).expect(403);
      expect(res.body.code).toBe('FEATURE_LOCKED');
      await t.get(path).expect(200);
    }
  });

  describe('website', () => {
    const slug = `site-${Date.now().toString(36)}`;
    const site = {
      slug, isPublished: true, headline: 'Hi', about: '', heroUrl: '', theme: 'evergreen', opensAt: '', closesAt: '', closedDays: [],
      acceptsPickup: true, acceptsDelivery: true, acceptsBookings: true, minOrder: 300, deliveryNote: '', prepMinutes: 25,
    };
    const guest = { contactName: 'Asha', contactPhone: '9800000001' };

    it('is private until published and gone when the plan ends', async () => {
      await t.put('storefront', { ...site, isPublished: false }).expect(200);
      await open('get', `sites/${slug}`).expect(404);
      await t.put('storefront', site).expect(200);
      const page = await open('get', `sites/${slug}`).expect(200);
      expect(page.body.categories[0].items[0].name).toBe('Dal');
      expect(JSON.stringify(page.body)).not.toContain('costPrice');
      await prisma.restaurant.update({ where: { id: t.restaurant.id }, data: { featureBlocks: ['storefront'] } });
      await open('get', `sites/${slug}`).expect(404);
      await prisma.restaurant.update({ where: { id: t.restaurant.id }, data: { featureBlocks: [] } });
      await pro.put('storefront', site).expect(403);
    });

    it('takes a delivery order through to the kitchen once it is accepted', async () => {
      const body = { ...guest, isDelivery: true, address: '12 Lake Road', items: t.items(2) };
      await open('post', `sites/${slug}/orders`, { ...body, items: t.items(1) }).expect(400); // under the minimum
      await open('post', `sites/${slug}/orders`, { ...body, address: '' }).expect(400);
      const { token } = (await open('post', `sites/${slug}/orders`, body).expect(201)).body;
      expect((await open('get', `online-orders/${token}`).expect(200)).body).toMatchObject({ stage: 'WAITING', total: 400 });
      const waiting = (await t.get('online-orders').expect(200)).body[0];
      expect(waiting).toMatchObject({ status: 'PENDING', total: 400 });
      const answers = await Promise.all([1, 2].map(() => t.post(`online-orders/${waiting.id}/decision`, { accept: true, readyMinutes: 30 })));
      expect(answers.map((a) => a.status).sort()).toEqual([201, 409]);
      const tracked = (await open('get', `online-orders/${token}`).expect(200)).body;
      expect(tracked).toMatchObject({ stage: 'COOKING', isDelivery: true });
      expect(tracked.orderNumber).toBeTruthy();
      expect(await prisma.delivery.count({ where: { order: { branchId: t.branch.id }, channel: 'WEBSITE' } })).toBe(1);
    });

    it('tells the guest why an order was declined', async () => {
      const { token } = (await open('post', `sites/${slug}/orders`, { ...guest, isDelivery: false, items: t.items(2) }).expect(201)).body;
      const waiting = (await t.get('online-orders')).body.find((o: { status: string }) => o.status === 'PENDING');
      await t.post(`online-orders/${waiting.id}/decision`, { accept: false, reason: 'Too busy' }).expect(201);
      expect((await open('get', `online-orders/${token}`)).body).toMatchObject({ stage: 'DECLINED', rejectReason: 'Too busy' });
    });

    it('books a table in the restaurant’s own time', async () => {
      const booking = { customerName: 'Ravi', phone: '9800000002', guestCount: 4, day: isoDay(2), time: '20:30' };
      const res = await open('post', `sites/${slug}/bookings`, booking).expect(201);
      expect(res.body.reservedAt).toBe(new Date(`${isoDay(2)}T20:30:00+05:30`).toISOString());
      await open('post', `sites/${slug}/bookings`, { ...booking, day: isoDay(-1) }).expect(400);
    });
  });

  it('takes kiosk orders and forgets old tablets', async () => {
    const { path } = (await t.post('kiosk/link', {}).expect(201)).body;
    const token = path.split('/').pop();
    expect((await open('get', `kiosk/${token}`).expect(200)).body.categories).toHaveLength(1);
    const res = await open('post', `kiosk/${token}/orders`, { eatIn: true, items: t.items(1) }).expect(201);
    expect(res.body).toMatchObject({ total: 200, upiVpa: 'test@upi' });
    await t.post('kiosk/link', { renew: true }).expect(201);
    await open('get', `kiosk/${token}`).expect(404);
  });

  it('runs a house account from bill to statement', async () => {
    const account = (await t.post('house-accounts', { name: 'Acme', gstin: '29ABCDE1234F1Z5', creditLimit: 500 }).expect(201)).body;
    const first = await order(2); // 400
    const charge = (amount: number) => ({ payments: [{ method: 'HOUSE_ACCOUNT', amount, reference: account.id }] });
    await t.post(`orders/${first.id}/checkout`, charge(450)).expect(400); // more than the bill
    await t.post(`orders/${first.id}/checkout`, charge(400)).expect(201);
    const second = await order(1);
    await t.post(`orders/${second.id}/checkout`, charge(200)).expect(400); // over the limit
    expect((await prisma.order.findUniqueOrThrow({ where: { id: second.id } })).status).toBe('OPEN');
    await t.post(`orders/${second.id}/payments`, { payment: { method: 'HOUSE_ACCOUNT', amount: 100, reference: account.id } }).expect(201);
    expect((await t.get('house-accounts')).body[0]).toMatchObject({ balance: 500, ageing: { days30: 500 } });

    await t.post(`orders/${first.id}/refund`, { amount: 100, method: 'HOUSE_ACCOUNT', reason: 'Cold food' }).expect(201);
    await t.post(`house-accounts/${account.id}/payments`, { amount: 150, method: 'UPI' }).expect(201);
    const statement = (await t.get(`house-accounts/${account.id}/statement`).expect(200)).body;
    expect(statement).toMatchObject({ opening: 0, closing: 250 });
    expect(statement.entries).toHaveLength(4);
    // An account of another restaurant is not a way to pay.
    const theirs = await prisma.houseAccount.create({ data: { branchId: pro.branch.id, name: 'Other' } });
    const third = await order(1);
    await t.post(`orders/${third.id}/checkout`, { payments: [{ method: 'HOUSE_ACCOUNT', amount: 200, reference: theirs.id }] }).expect(400);
  });

  it('files the month and balances every Tally voucher', async () => {
    const cash = await order(1);
    await t.post(`orders/${cash.id}/checkout`, { payments: [{ method: 'CASH', amount: 200 }], tipAmount: 0 }).expect(201);
    const month = isoDay().slice(0, 7);
    const { body } = await t.get(`tax-filing?month=${month}`).expect(200);
    // 400 to Acme less the 100 refund, prices include 5% GST.
    expect(body.b2b).toHaveLength(1);
    expect(body.b2b[0]).toMatchObject({ gstin: '29ABCDE1234F1Z5', rate: 5, taxable: 285.71 });
    expect(body.b2c).toEqual([expect.objectContaining({ rate: 5, taxable: 190.48, tax: 9.52 })]);
    const xml = (await t.get(`tax-filing/tally.xml?month=${month}`).expect(200)).text ?? '';
    const amounts = [...xml.matchAll(/<AMOUNT>(-?[\d.]+)<\/AMOUNT>/g)].map((m) => Number(m[1]));
    expect(amounts.length).toBeGreaterThan(3);
    expect(amounts.reduce((a, b) => a + b, 0)).toBeCloseTo(0, 2);
    await t.get(`tax-filing/gst.csv?month=${month}`).expect(200);
    await t.get('tax-filing?month=2026-13').expect(400);
  });

  it('gives members their discount and nobody else', async () => {
    await t.post('memberships/plans', { name: 'Gold', price: 999, validDays: 365, discountPercent: 10, maxDiscount: 30 }).expect(201);
    const plan = (await t.get('memberships')).body.plans[0];
    const sale = { planId: plan.id, name: 'Meera', phone: '9800000009', method: 'CASH' };
    const first = (await t.post('memberships', sale).expect(201)).body;
    const renewal = (await t.post('memberships', sale).expect(201)).body;
    expect(renewal.startsAt).toBe(first.endsAt);
    const member = await prisma.customer.findFirstOrThrow({ where: { branchId: t.branch.id, phone: '9800000009' } });
    expect((await t.get(`memberships/customers/${member.id}?subtotal=400`)).body.membership.discount).toBe(30);
    const bill = await order(2);
    await t.post(`orders/${bill.id}/checkout`, { payments: [{ method: 'CASH', amount: 400 }], useMembership: true }).expect(400);
    const paid = await t.post(`orders/${bill.id}/checkout`, { payments: [{ method: 'CASH', amount: 370 }], useMembership: true, customerId: member.id }).expect(201);
    expect(Number(paid.body.totalAmount ?? paid.body.order?.totalAmount)).toBe(370);
    expect((await t.get('memberships')).body).toMatchObject({ activeMembers: 1, discountGiven: 30 });
  });

  it('takes a banquet from enquiry to a paid advance', async () => {
    const event = {
      title: 'Reception', kind: 'Wedding', hostName: 'Kiran', hostPhone: '9800000003', eventDate: isoDay(30), guests: 100,
      lines: [{ name: 'Buffet', rate: 500, quantity: 1, perGuest: true }], discount: 0, taxPercent: 5,
    };
    const { id } = (await t.post('events', event).expect(201)).body;
    const { publicToken } = (await t.get(`events/${id}`)).body;
    await open('get', `quotes/${publicToken}`).expect(404); // still being written
    await t.patch(`events/${id}/status`, { status: 'QUOTED' }).expect(200);
    const quote = (await open('get', `quotes/${publicToken}`).expect(200)).body;
    expect(quote.total).toBe(52500);
    expect(quote.notes).toBeUndefined();
    await open('post', `quotes/${publicToken}/accept`, { total: 1 }).expect(400);
    await open('post', `quotes/${publicToken}/accept`, { total: 52500 }).expect(201);
    expect((await t.get(`events/${id}`)).body.status).toBe('CONFIRMED');
    await t.post(`events/${id}/payments`, { amount: 20000, method: 'UPI' }).expect(201);
    await t.post(`events/${id}/payments`, { amount: 40000, method: 'UPI' }).expect(400);
    await t.put(`events/${id}`, { ...event, guests: 120 }).expect(200);
    expect((await t.get(`events/${id}`)).body).toMatchObject({ total: 63000, paid: 20000, acceptedAt: null });
  });

  it('counts stock and explains what is missing', async () => {
    const make = (name: string, stock: number) =>
      prisma.ingredient.create({
        data: { branchId: t.branch.id, name, unit: 'KG', currentStock: stock, costPerUnit: 100, stockBatches: { create: { branchId: t.branch.id, batchNumber: 'A', quantityReceived: stock, quantityRemaining: stock, unitCost: 100 } } },
      });
    const [rice, flour] = [await make('Rice', 10), await make('Flour', 5)];
    const { id } = (await t.post('stock-counts').expect(201)).body;
    expect((await t.post('stock-counts').expect(201)).body.id).toBe(id);
    expect((await t.get(`stock-counts/${id}`)).body.lines.every((l: { expected: unknown }) => l.expected === null)).toBe(true);
    await t.post(`stock-counts/${id}/finish`).expect(400);
    await t.patch(`stock-counts/${id}`, { lines: [{ ingredientId: rice.id, counted: 8 }, { ingredientId: flour.id, counted: 5.5 }] }).expect(200);
    const done = (await t.post(`stock-counts/${id}/finish`).expect(201)).body;
    expect(done.varianceValue).toBe(-150);
    expect(done.lines.find((l: { name: string }) => l.name === 'Rice')).toMatchObject({ expected: 10, difference: -2, value: -200 });
    const after = await prisma.ingredient.findMany({ where: { id: { in: [rice.id, flour.id] } }, include: { stockBatches: true }, orderBy: { name: 'asc' } });
    expect(after.map((i) => Number(i.currentStock))).toEqual([5.5, 8]);
    for (const i of after) expect(i.stockBatches.reduce((sum, b) => sum + Number(b.quantityRemaining), 0)).toBe(Number(i.currentStock));
    await t.post(`stock-counts/${id}/finish`).expect(400);
  });

  describe('two outlets', () => {
    let second: { id: string };
    const at = (method: 'get' | 'post', path: string, body: object = {}) =>
      request(app.getHttpServer())[method](`/api/v1/${path}?branchId=${second.id}`).set('Cookie', t.cookie).send(body);
    beforeAll(async () => {
      second = await prisma.branch.create({ data: { restaurantId: t.restaurant.id, name: 'Second', users: { create: { userId: t.user.id } } } });
    });

    it('moves stock and its cost from one to the other', async () => {
      const rice = await prisma.ingredient.findFirstOrThrow({ where: { branchId: t.branch.id, name: 'Rice' } });
      const ask = { direction: 'ASK', otherBranchId: t.branch.id, lines: [{ ingredientId: rice.id, quantity: 4 }] };
      const { id } = (await at('post', 'stock-transfers', ask).expect(201)).body;
      const line = (await t.get('stock-transfers')).body.transfers[0].lines[0];
      await at('post', `stock-transfers/${id}/send`, { lines: [] }).expect(404); // only the sender sends
      await t.post(`stock-transfers/${id}/send`, { lines: [{ id: line.id, quantity: 50 }] }).expect(400);
      expect((await t.get('stock-transfers')).body.transfers[0].status).toBe('REQUESTED');
      await t.post(`stock-transfers/${id}/send`, { lines: [{ id: line.id, quantity: 3 }] }).expect(201);
      await at('post', `stock-transfers/${id}/receive`, { lines: [{ id: line.id, quantity: 9 }] }).expect(400);
      await at('post', `stock-transfers/${id}/receive`, { lines: [{ id: line.id, quantity: 2.5 }] }).expect(201);
      await at('post', `stock-transfers/${id}/receive`, { lines: [] }).expect(400);
      const theirs = await prisma.ingredient.findFirstOrThrow({ where: { branchId: second.id, name: 'Rice' } });
      expect([Number(theirs.currentStock), Number(theirs.costPerUnit)]).toEqual([2.5, 100]);
      expect(Number((await prisma.ingredient.findUniqueOrThrow({ where: { id: rice.id } })).currentStock)).toBe(5);
      await t.post('stock-transfers', { ...ask, direction: 'SEND', otherBranchId: pro.branch.id }).expect(400);
    });

    it('publishes dishes and keeps local prices when asked', async () => {
      const send = (prices: boolean) => t.post('central-menu/publish', { menuItemIds: [t.dish.id], branchIds: [second.id], prices });
      expect((await send(true).expect(201)).body).toEqual({ added: 1, updated: 0 });
      const copy = await prisma.menuItem.findFirstOrThrow({ where: { branchId: second.id, name: 'Dal' } });
      await prisma.menuItem.update({ where: { id: copy.id }, data: { price: 250 } });
      expect((await send(false).expect(201)).body).toEqual({ added: 0, updated: 1 });
      expect((await t.get('central-menu')).body.dishes[0].outlets[second.id].price).toBe(250);
      await send(true).expect(201);
      expect(Number((await prisma.menuItem.findUniqueOrThrow({ where: { id: copy.id } })).price)).toBe(200);
      await t.post('central-menu/publish', { menuItemIds: [t.dish.id], branchIds: [pro.branch.id], prices: true }).expect((r) => expect(r.status).toBeGreaterThanOrEqual(400));
    });
  });

  it('plans shifts, copies weeks and works out pay', async () => {
    await prisma.user.update({ where: { id: t.user.id }, data: { hourlyRate: 100 } });
    const shift = { userId: t.user.id, day: isoDay(7), startTime: '18:00', endTime: '02:00' };
    await t.post('roster', shift).expect(201);
    await t.post('roster', { ...shift, startTime: '23:00', endTime: '23:30' }).expect(400);
    expect((await t.get(`roster?from=${isoDay(7)}`)).body).toMatchObject({ plannedHours: 8, plannedCost: 800 });
    expect((await t.post('roster/copy-week', { from: isoDay(7), to: isoDay(14) }).expect(201)).body).toEqual({ copied: 1 });
    expect((await t.post('roster/copy-week', { from: isoDay(7), to: isoDay(14) }).expect(201)).body).toEqual({ copied: 0 });

    const start = new Date(`${isoDay(-1)}T10:20:00+05:30`);
    await prisma.rosterShift.create({ data: { branchId: t.branch.id, userId: t.user.id, day: isoDay(-1), startTime: '10:00', endTime: '14:00' } });
    await prisma.rosterShift.create({ data: { branchId: t.branch.id, userId: t.user.id, day: isoDay(-2), startTime: '10:00', endTime: '14:00' } });
    await prisma.attendanceEntry.create({ data: { branchId: t.branch.id, userId: t.user.id, clockIn: start, clockOut: new Date(start.getTime() + 3 * 3_600_000) } });
    const pay = (await t.get(`roster/pay-sheet?from=${isoDay(-3)}&to=${isoDay(-1)}`).expect(200)).body;
    expect(pay.people[0]).toMatchObject({ plannedHours: 8, workedHours: 3, late: 1, missed: 1, pay: 300 });
  });

  it('keeps an honest food safety log', async () => {
    await t.post('food-safety/starters').expect(201);
    await t.post('food-safety/starters').expect(400);
    const { checklists } = (await t.get('food-safety')).body;
    expect(checklists).toHaveLength(3);
    const fridge = checklists[0];
    const answers = fridge.items.map((i: { id: string; min: number }) => ({ id: i.id, value: i.min }));
    answers[0].value = 12;
    await t.post(`food-safety/${fridge.id}/runs`, { answers }).expect(400); // needs to say what was done
    answers[0].note = 'Moved food, called service';
    expect((await t.post(`food-safety/${fridge.id}/runs`, { answers }).expect(201)).body).toEqual({ issues: 1 });
    await t.post(`food-safety/${fridge.id}/runs`, { answers }).expect(409);
    expect((await t.get('food-safety/log')).body.runs[0]).toMatchObject({ issues: 1, completedBy: 'Owner' });
  });

  it('shows the captain ready food and lets it be served once', async () => {
    const placed = (await t.post('orders', { type: 'DINE_IN', tableId: t.table.id, items: t.items(1) }).expect(201)).body;
    const kot = await prisma.kot.findFirstOrThrow({ where: { orderId: placed.id } });
    await t.post(`captain/tickets/${kot.id}/served`).expect(409);
    await t.patch(`kds/tickets/${kot.id}/status`, { status: 'READY' }).expect(200);
    const table = (await t.get('captain').expect(200)).body.floors[0].tables[0];
    expect(table.orders[0].ready[0].items).toEqual([{ name: 'Dal', quantity: 1 }]);
    await t.post(`captain/tickets/${kot.id}/served`).expect(201);
    await t.post(`captain/tickets/${kot.id}/served`).expect(409);
  });
});
