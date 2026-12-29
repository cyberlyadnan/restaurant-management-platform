import { randomBytes } from 'node:crypto';
import type { PrismaClient } from '@prisma/client';
import { eventTotals, type EventLineDto, type EventStatusDto } from '@nodedr-restaurant/types';

// Sample data for the website, captain, house account, membership and banquet
// screens. Each part runs only while its own table is empty for the outlet, so
// a demo made by an older version gets it too and nothing is ever doubled.

const DAY = 86_400_000;
const IST = 5.5 * 3_600_000;
const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const dayAfter = (days: number) => new Date(Date.now() + IST + days * DAY).toISOString().slice(0, 10);
const ago = (days: number) => new Date(Date.now() - days * DAY);

export interface DemoExtras {
  prefix: string;
  branchId: string;
  /** First two digits of a GSTIN: the outlet's state. */
  stateCode: string;
  site: { slug: string; theme: string; headline: string; about: string; deliveryNote: string };
  staff: { managerId: string; cashierId: string };
}

export async function seedDemoExtras(prisma: PrismaClient, b: DemoExtras) {
  await website(prisma, b);
  await accounts(prisma, b);
  await memberships(prisma, b);
  await banquets(prisma, b);
}

/** A guest calling and a plate waiting, so the captain screen has something to do. */
export async function seedDemoFloorCalls(prisma: PrismaClient, prefix: string, branchId: string) {
  if ((await prisma.serviceRequest.count({ where: { branchId } })) > 0) return;
  const running = await prisma.order.findMany({
    where: { branchId, status: 'OPEN', type: 'DINE_IN', tableId: { not: null } },
    orderBy: { createdAt: 'asc' },
    include: { kots: { where: { status: { in: ['NEW', 'ACCEPTED', 'PREPARING'] } }, include: { items: true } } },
  });
  if (running[0]?.tableId) await prisma.serviceRequest.create({ data: { id: `${prefix}-call-1`, branchId, tableId: running[0].tableId, type: 'WATER' } });
  const ticket = running.slice(1).find((o) => o.kots.length > 0)?.kots[0];
  if (!ticket) return;
  await prisma.kot.update({ where: { id: ticket.id }, data: { status: 'READY', acceptedAt: ticket.acceptedAt ?? ticket.createdAt, readyAt: new Date() } });
  await prisma.kotItem.updateMany({ where: { kotId: ticket.id }, data: { status: 'READY' } });
  await prisma.orderItem.updateMany({ where: { id: { in: ticket.items.map((i) => i.orderItemId) } }, data: { status: 'READY' } });
}

async function website(prisma: PrismaClient, b: DemoExtras) {
  const { branchId, prefix } = b;
  if ((await prisma.storefrontSite.count({ where: { branchId } })) === 0) {
    await prisma.storefrontSite.create({
      data: { branchId, ...b.site, heroUrl: '/photos/places/dining-room.webp', isPublished: true, opensAt: '11:00', closesAt: '23:30', acceptsPickup: true, acceptsDelivery: true, acceptsBookings: true, minOrder: 200, prepMinutes: 30 },
    });
  }
  if ((await prisma.onlineOrder.count({ where: { branchId } })) > 0) return;

  const cart = async (dishes: [string, number][]) => {
    const menu = await prisma.menuItem.findMany({ where: { id: { in: dishes.map(([key]) => `${prefix}-item-${key}`) } } });
    const lines = dishes.flatMap(([key, quantity]) => {
      const dish = menu.find((m) => m.id === `${prefix}-item-${key}`);
      return dish ? [{ dish, quantity }] : [];
    });
    const summary = lines.map(({ dish, quantity }) => ({ name: dish.name, quantity, lineTotal: round2(Number(dish.price) * quantity) }));
    return { items: lines.map(({ dish, quantity }) => ({ menuItemId: dish.id, quantity, modifierIds: [] })), summary, total: round2(summary.reduce((sum, l) => sum + l.lineTotal, 0)) };
  };
  const base = (n: number, minutes: number) => ({ id: `${prefix}-web-${n}`, branchId, publicToken: randomBytes(18).toString('base64url'), createdAt: new Date(Date.now() - minutes * 60_000) });
  await prisma.onlineOrder.createMany({
    data: [
      { ...base(1, 3), ...(await cart([['chicken-biryani', 2], ['dal-makhani', 1], ['butter-naan', 4]])), isDelivery: true, contactName: 'Ritika Sen', contactPhone: '9000071001', address: 'Flat 302, Palm Residency', landmark: 'Opposite the park', notes: 'Less spicy, please' },
      { ...base(2, 7), ...(await cart([['paneer-tikka', 1], ['garlic-naan', 2], ['jeera-rice', 1]])), isDelivery: false, contactName: 'Dev Malhotra', contactPhone: '9000071002' },
      { ...base(3, 95), ...(await cart([['butter-chicken', 2], ['butter-naan', 6]])), isDelivery: true, contactName: 'Sana Qureshi', contactPhone: '9000071003', address: '41, Airport Road', status: 'REJECTED', rejectReason: 'Sorry, that address is too far for us', decidedAt: new Date(Date.now() - 92 * 60_000) },
    ],
  });
  // One accepted order, tied to the delivery already on the board.
  const live = await prisma.order.findUnique({ where: { id: `${prefix}-live-d0` }, include: { items: true, delivery: true, onlineOrder: true } });
  if (live?.delivery && !live.onlineOrder) {
    await prisma.onlineOrder.create({
      data: {
        ...base(4, 18), isDelivery: true, status: 'ACCEPTED', readyMinutes: 30, decidedAt: new Date(Date.now() - 16 * 60_000), orderId: live.id,
        contactName: live.delivery.contactName, contactPhone: live.delivery.contactPhone, address: live.delivery.address, landmark: live.delivery.landmark,
        items: live.items.map((i) => ({ menuItemId: i.menuItemId, quantity: i.quantity, modifierIds: [] })),
        summary: live.items.map((i) => ({ name: i.nameSnapshot, quantity: i.quantity, lineTotal: Number(i.lineTotal) })),
        total: live.totalAmount,
      },
    });
    await prisma.delivery.update({ where: { id: live.delivery.id }, data: { channel: 'WEBSITE' } });
  }
}

async function accounts(prisma: PrismaClient, b: DemoExtras) {
  const { branchId, prefix } = b;
  if ((await prisma.houseAccount.count({ where: { branchId } })) > 0) return;
  // Past bills move onto the accounts, so every statement line opens a real
  // bill. Cash bills stay out of it: the till has already been counted.
  const bills = await prisma.order.findMany({
    where: {
      branchId, status: 'PAID', customerId: null, type: { in: ['DINE_IN', 'TAKEAWAY'] }, tipAmount: 0, totalAmount: { gte: 700 }, billedAt: { not: null },
      refunds: { none: {} }, payments: { some: {}, every: { method: { in: ['UPI', 'CARD'] } } },
    },
    orderBy: { billedAt: 'asc' },
    include: { payments: true },
  });
  const single = bills.filter((o) => o.payments.length === 1);
  const gstin = (letters: string, digits: string) => `${b.stateCode}${letters}${digits}F1Z5`;
  // `settledTo`: the last payment covered every bill older than this many days.
  const list = [
    { key: 'office', name: 'Brightline Software', contactName: 'Neha Kulkarni', phone: '9000081001', gstin: gstin('AABCB', '4821'), address: '3rd Floor, Orchid Business Park', every: 5, from: 75, settledTo: 24 },
    { key: 'school', name: 'Greenfield School', contactName: 'Joseph Mathew', phone: '9000081002', gstin: gstin('AAGTG', '1175'), address: '9, School Lane', every: 9, from: 75, settledTo: 50 },
    { key: 'studio', name: 'Studio Nair Architects', contactName: 'Priya Nair', phone: '9000081003', gstin: gstin('AAKFN', '6630'), address: '22, Hill View', every: 14, from: 74, settledTo: null },
    { key: 'clinic', name: 'Lotus Dental Clinic', contactName: 'Dr. Farhan Ali', phone: '9000081004', gstin: null, address: '5, Market Street', every: 11, from: 60, settledTo: 0 },
    { key: 'regular', name: 'Col. Vikram Shetty', contactName: null, phone: '9000081005', gstin: null, address: null, every: 6, from: 26, settledTo: null },
  ];
  const used = new Set<string>();
  for (const { key, every, from, settledTo, ...account } of list) {
    const accountId = `${prefix}-account-${key}`;
    const mine: typeof single = [];
    for (let back = from; back >= 0; back -= every) {
      const bill = single.find((o) => !used.has(o.id) && Math.abs(o.billedAt!.getTime() - ago(back).getTime()) < 1.2 * DAY);
      if (!bill) continue;
      used.add(bill.id);
      mine.push(bill);
    }
    const settled = settledTo === null ? [] : mine.filter((o) => o.billedAt! < ago(settledTo));
    const sum = (orders: typeof mine) => round2(orders.reduce((total, o) => total + Number(o.totalAmount), 0));
    const paid = sum(settled);
    const owed = round2(sum(mine) - paid);
    const paidAt = new Date(Math.min(Date.now(), Math.max(0, ...settled.map((o) => o.billedAt!.getTime())) + 6 * 3_600_000));
    await prisma.$transaction([
      prisma.houseAccount.create({
        data: { ...account, id: accountId, branchId, createdAt: ago(from + 5), creditLimit: key === 'office' ? null : Math.max(10_000, Math.ceil((owed * 1.4) / 5000) * 5000) },
      }),
      prisma.houseAccountEntry.createMany({
        data: [
          ...mine.map((o) => ({ accountId, type: 'CHARGE' as const, amount: o.totalAmount, orderId: o.id, createdById: b.staff.cashierId, createdAt: o.billedAt! })),
          ...(paid > 0 ? [{ accountId, type: 'PAYMENT' as const, amount: paid, method: 'BANK_TRANSFER' as const, note: 'NEFT', createdById: b.staff.managerId, createdAt: paidAt }] : []),
        ],
      }),
      prisma.payment.updateMany({ where: { id: { in: mine.map((o) => o.payments[0].id) } }, data: { method: 'HOUSE_ACCOUNT', reference: accountId } }),
    ]);
  }
}

async function memberships(prisma: PrismaClient, b: DemoExtras) {
  const { branchId, prefix } = b;
  if ((await prisma.membershipPlan.count({ where: { branchId } })) > 0) return;
  const plans = [
    { key: 'silver', name: 'Silver', price: 499, validDays: 180, discountPercent: 5, maxDiscount: 150, perks: 'Free masala chai on every visit' },
    { key: 'gold', name: 'Gold', price: 999, validDays: 365, discountPercent: 10, maxDiscount: 300, perks: 'Free dessert on your birthday' },
    { key: 'platinum', name: 'Platinum', price: 2499, validDays: 365, discountPercent: 15, maxDiscount: 600, perks: 'Priority booking on weekends' },
  ];
  await prisma.membershipPlan.createMany({ data: plans.map(({ key, ...plan }) => ({ ...plan, id: `${prefix}-card-${key}`, branchId, createdAt: ago(400) })) });

  // [guest number, card, days since it was bought]
  const sold: [number, string, number][] = [[0, 'gold', 341], [1, 'platinum', 120], [2, 'silver', 171], [3, 'gold', 62], [5, 'gold', 21], [6, 'silver', 12], [7, 'platinum', 9], [8, 'gold', 352], [10, 'silver', 40], [11, 'gold', 4], [12, 'silver', 193], [15, 'gold', 88]];
  for (const [n, key, days] of sold) {
    const customerId = `${prefix}-guest-${n}`;
    if (!(await prisma.customer.findUnique({ where: { id: customerId } }))) continue;
    const plan = plans.find((p) => p.key === key)!;
    const startsAt = ago(days);
    const endsAt = new Date(startsAt.getTime() + plan.validDays * DAY);
    await prisma.membership.create({
      data: { id: `${prefix}-member-${n}`, branchId, planId: `${prefix}-card-${key}`, customerId, price: plan.price, method: n % 2 ? 'UPI' : 'CARD', startsAt, endsAt, soldById: b.staff.cashierId, createdAt: startsAt },
    });
    // The card was used on their recent bills: discount, tax and payment all
    // move together, so the bill still adds up.
    const visits = await prisma.order.findMany({
      where: { branchId, customerId, status: 'PAID', discountAmount: 0, loyaltyDiscountAmount: 0, billedAt: { gt: startsAt, lt: endsAt }, refunds: { none: {} }, giftCardRedemptions: { none: {} }, payments: { some: {}, every: { method: { in: ['UPI', 'CARD'] } } } },
      orderBy: { billedAt: 'desc' },
      take: 6,
      include: { payments: true },
    });
    for (const order of visits.filter((o) => o.payments.length === 1)) {
      const subtotal = Number(order.subtotal);
      const off = round2(Math.min((subtotal * plan.discountPercent) / 100, plan.maxDiscount));
      await prisma.$transaction([
        prisma.order.update({ where: { id: order.id }, data: { discountAmount: off, memberDiscountAmount: off, taxAmount: round2((Number(order.taxAmount) * (subtotal - off)) / subtotal), totalAmount: round2(Number(order.totalAmount) - off) } }),
        prisma.payment.update({ where: { id: order.payments[0].id }, data: { amount: round2(Number(order.payments[0].amount) - off) } }),
      ]);
    }
  }
}

const TERMS = '50% advance confirms the booking. The balance is due on the day.\nFinal guest count to be confirmed 3 days before the event.';
interface DemoEvent {
  title: string; kind: string; status: EventStatusDto; hostName: string; day: number; start: string; end: string; guests: number; venue: string;
  lines: EventLineDto[]; discount?: number; paid?: number; notes?: string;
}
const each = (name: string, rate: number): EventLineDto => ({ name, rate, quantity: 1, perGuest: true });
const flat = (name: string, rate: number, quantity = 1): EventLineDto => ({ name, rate, quantity, perGuest: false });
// `day` counts from today; `paid` is the share of the total received so far.
const EVENTS: DemoEvent[] = [
  { title: 'Team lunch for a product launch', kind: 'Corporate', status: 'ENQUIRY', hostName: 'Neel Joshi', day: 24, start: '12:30', end: '15:30', guests: 45, venue: 'Terrace', lines: [], notes: 'Called in the morning. Wants a projector and a quiet corner.' },
  { title: 'Bhatt baby shower', kind: 'Other', status: 'ENQUIRY', hostName: 'Pooja Bhatt', day: 33, start: '11:00', end: '14:00', guests: 35, venue: 'Terrace', lines: [each('Vegetarian lunch buffet', 750)], notes: 'All vegetarian, no onion or garlic for 8 guests.' },
  { title: 'Kapoor silver anniversary', kind: 'Anniversary', status: 'QUOTED', hostName: 'Rohan Kapoor', day: 18, start: '19:30', end: '23:00', guests: 60, venue: 'Terrace', lines: [each('Dinner buffet, 2 starters and 5 mains', 1150), each('Welcome drinks', 120), flat('Flower decoration', 14000), flat('Cake, 4 kg', 1100, 4)], discount: 3000 },
  { title: 'Iyer engagement ceremony', kind: 'Engagement', status: 'QUOTED', hostName: 'Meera Iyer', day: 41, start: '18:00', end: '22:30', guests: 120, venue: 'Whole restaurant', lines: [each('South Indian dinner', 980), each('Filter coffee and sweets counter', 160), flat('Stage and lights', 32000), flat('Nadaswaram group', 18000)] },
  { title: 'Mehta wedding reception', kind: 'Wedding', status: 'CONFIRMED', hostName: 'Aarav Mehta', day: 27, start: '19:00', end: '23:30', guests: 250, venue: 'Garden lawn, Hill Road', lines: [each('Grand dinner buffet with live counters', 1450), each('Mocktail bar', 180), flat('Serving team', 1200, 22), flat('Transport and setup', 18000)], discount: 15000, paid: 0.5, notes: 'Site visit done. Generator needed from 6 pm.' },
  { title: "Diya's 8th birthday", kind: 'Birthday', status: 'CONFIRMED', hostName: 'Ananya Das', day: 5, start: '17:00', end: '20:00', guests: 30, venue: 'Ground floor', lines: [each('Kids menu with pizza and kulfi', 520), flat('Balloon decoration', 6500), flat('Magician, 1 hour', 5000)], paid: 0.6 },
  { title: 'Doctors association dinner', kind: 'Corporate', status: 'COMPLETED', hostName: 'Imran Sheikh', day: -12, start: '20:00', end: '23:00', guests: 70, venue: 'Terrace', lines: [each('Dinner buffet', 1100), flat('Sound system', 4000)], paid: 1 },
  { title: 'Menon house-warming lunch', kind: 'Outdoor catering', status: 'COMPLETED', hostName: 'Leela Menon', day: -33, start: '12:00', end: '15:00', guests: 90, venue: 'Host residence', lines: [each('Onam-style lunch on banana leaf', 640), flat('Transport', 5000), flat('Serving team', 1000, 8)], paid: 1 },
  { title: 'Gill family reunion', kind: 'Other', status: 'LOST', hostName: 'Simran Gill', day: -20, start: '13:00', end: '16:00', guests: 40, venue: 'Terrace', lines: [each('Punjabi lunch buffet', 890)], notes: 'Chose a hall closer to home.' },
];

async function banquets(prisma: PrismaClient, b: DemoExtras) {
  const { branchId, prefix } = b;
  if ((await prisma.cateringEvent.count({ where: { branchId } })) > 0) return;
  for (const [i, e] of EVENTS.entries()) {
    const { subtotal, total } = eventTotals({ guests: e.guests, lines: e.lines, discount: e.discount ?? 0, taxPercent: 5 });
    const asked = ago(Math.max(1, 14 - Math.min(0, e.day)));
    const share = e.paid ?? 0;
    const advance = share === 1 ? round2(total / 2) : Math.round((total * share) / 500) * 500;
    const createdById = b.staff.managerId;
    await prisma.cateringEvent.create({
      data: {
        id: `${prefix}-event-${i}`, branchId, publicToken: randomBytes(18).toString('base64url'), title: e.title, kind: e.kind, status: e.status, hostName: e.hostName, hostPhone: `90000910${String(10 + i)}`,
        eventDate: dayAfter(e.day), startTime: e.start, endTime: e.end, guests: e.guests, venue: e.venue, lines: e.lines as object[], discount: e.discount ?? 0, taxPercent: 5, subtotal, total, terms: TERMS, notes: e.notes,
        createdAt: asked, acceptedAt: share > 0 ? new Date(asked.getTime() + DAY / 2) : null,
        payments: {
          create: share === 0 ? [] : [
            { amount: advance, method: 'UPI' as const, note: 'Advance', createdById, createdAt: new Date(asked.getTime() + DAY * 0.6) },
            ...(share === 1 ? [{ amount: round2(total - advance), method: 'BANK_TRANSFER' as const, note: 'Balance', createdById, createdAt: ago(-e.day) }] : []),
          ],
        },
      },
    });
  }
}
