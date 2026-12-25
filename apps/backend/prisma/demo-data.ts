import type { PrismaClient } from '@prisma/client';

// Believable trading history for the demo restaurants, so every report and
// insight has something real to show in a sales demo. Only `seed.ts` calls it,
// and only for branches that have no history yet.

const DAY = 86_400_000;
const IST = 5.5 * 3_600_000;
const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

// Same data on every machine for the same day: screenshots and docs match.
function randomFrom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Station = 'main' | 'tandoor' | 'bar';
interface Dish { key: string; name: string; cat: string; station: Station; price: number; cost: number | null; veg: boolean; tax: number; weight: number; desc: string; prep: number; spice?: 'MILD' | 'MEDIUM' | 'HOT'; crust?: boolean }

const CATS = ['Starters', 'Tandoor', 'Main Course', 'Breads', 'Rice & Biryani', 'Desserts', 'Drinks'];
const d = (key: string, name: string, cat: string, station: Station, price: number, cost: number | null, veg: boolean, weight: number, prep: number, desc: string, extra: Partial<Dish> = {}): Dish =>
  ({ key, name, cat, station, price, cost, veg, weight, prep, desc, tax: cat === 'Drinks' && station === 'bar' && price < 100 ? 18 : 5, ...extra });

export const DISHES: Dish[] = [
  d('paneer-tikka', 'Paneer Tikka', 'Tandoor', 'tandoor', 280, 96, true, 9, 14, 'Cottage cheese in smoked chilli yoghurt, charred in the tandoor', { spice: 'MEDIUM' }),
  d('chicken-65', 'Chicken 65', 'Starters', 'main', 320, 118, false, 8, 12, 'Crisp chicken tossed with curry leaves and red chilli', { spice: 'HOT' }),
  d('margherita', 'Margherita Pizza', 'Main Course', 'main', 420, 138, true, 4, 16, 'San Marzano tomato, fresh mozzarella and basil', { crust: true }),
  d('butter-chicken', 'Butter Chicken', 'Main Course', 'main', 480, 172, false, 12, 15, 'Tandoori chicken simmered in tomato, butter and kasuri methi', { spice: 'MILD' }),
  d('mojito', 'Virgin Mojito', 'Drinks', 'bar', 220, 42, true, 7, 4, 'Mint, lime and soda over crushed ice'),
  d('cola', 'Coca-Cola', 'Drinks', 'bar', 90, 38, true, 8, 1, 'Chilled 300 ml'),
  d('dahi-kebab', 'Dahi Ke Kebab', 'Starters', 'main', 290, 88, true, 5, 12, 'Hung curd patties with a crisp shell and soft centre', { spice: 'MILD' }),
  d('masala-peanut', 'Masala Peanuts', 'Starters', 'main', 140, 32, true, 4, 5, 'Roasted peanuts, onion, tomato and lime', { spice: 'MEDIUM' }),
  d('fish-amritsari', 'Amritsari Fish', 'Starters', 'main', 420, 212, false, 3, 14, 'Carom-spiced river sole in a gram flour crust', { spice: 'MEDIUM' }),
  d('malai-broccoli', 'Malai Broccoli', 'Tandoor', 'tandoor', 310, 112, true, 2, 13, 'Broccoli in cream, cheese and white pepper', { spice: 'MILD' }),
  d('murgh-tikka', 'Murgh Tikka', 'Tandoor', 'tandoor', 380, 134, false, 8, 15, 'Chicken thigh in Kashmiri chilli and mustard oil', { spice: 'MEDIUM' }),
  d('seekh-kebab', 'Mutton Seekh Kebab', 'Tandoor', 'tandoor', 460, 238, false, 4, 16, 'Hand-minced mutton with ginger and green chilli', { spice: 'HOT' }),
  d('dal-makhani', 'Dal Makhani', 'Main Course', 'main', 320, 74, true, 11, 10, 'Black lentils, slow-cooked overnight', { spice: 'MILD' }),
  d('paneer-makhani', 'Paneer Butter Masala', 'Main Course', 'main', 380, 142, true, 9, 13, 'Paneer in a silky tomato and cashew gravy', { spice: 'MILD' }),
  d('kadhai-paneer', 'Kadhai Paneer', 'Main Course', 'main', 370, 138, true, 5, 13, 'Paneer, peppers and crushed coriander seed', { spice: 'MEDIUM' }),
  d('rogan-josh', 'Mutton Rogan Josh', 'Main Course', 'main', 560, 296, false, 5, 18, 'Kashmiri lamb curry with fennel and dried ginger', { spice: 'MEDIUM' }),
  d('prawn-curry', 'Malabar Prawn Curry', 'Main Course', 'main', 590, 334, false, 2, 16, 'Prawns in coconut milk, raw mango and curry leaf', { spice: 'MEDIUM' }),
  d('veg-kofta', 'Malai Kofta', 'Main Course', 'main', 360, null, true, 2, 14, 'Paneer dumplings in a saffron cream gravy', { spice: 'MILD' }),
  d('butter-naan', 'Butter Naan', 'Breads', 'tandoor', 70, 14, true, 26, 5, 'Leavened bread brushed with white butter'),
  d('garlic-naan', 'Garlic Naan', 'Breads', 'tandoor', 90, 18, true, 18, 5, 'Naan with garlic and coriander'),
  d('tandoori-roti', 'Tandoori Roti', 'Breads', 'tandoor', 40, 8, true, 20, 4, 'Whole wheat bread from the tandoor'),
  d('jeera-rice', 'Jeera Rice', 'Rice & Biryani', 'main', 190, 44, true, 9, 8, 'Basmati tempered with cumin and ghee'),
  d('chicken-biryani', 'Chicken Dum Biryani', 'Rice & Biryani', 'main', 420, 164, false, 13, 18, 'Sealed and slow-cooked with saffron, served with raita', { spice: 'MEDIUM' }),
  d('veg-biryani', 'Vegetable Biryani', 'Rice & Biryani', 'main', 340, 108, true, 5, 16, 'Seasonal vegetables, mint and fried onion', { spice: 'MEDIUM' }),
  d('mutton-biryani', 'Mutton Biryani', 'Rice & Biryani', 'main', 540, 282, false, 5, 20, 'Bone-in mutton layered with aged basmati', { spice: 'HOT' }),
  d('gulab-jamun', 'Gulab Jamun', 'Desserts', 'main', 140, 28, true, 9, 3, 'Two warm milk dumplings in cardamom syrup'),
  d('rasmalai', 'Saffron Rasmalai', 'Desserts', 'main', 190, 62, true, 4, 3, 'Chenna discs in thickened saffron milk'),
  d('kulfi', 'Pistachio Kulfi', 'Desserts', 'main', 170, 58, true, 3, 3, 'Slow-reduced milk, frozen on a stick'),
  d('lassi', 'Sweet Lassi', 'Drinks', 'bar', 140, 34, true, 8, 3, 'Thick yoghurt, whipped with rose water'),
  d('lime-soda', 'Fresh Lime Soda', 'Drinks', 'bar', 110, 18, true, 10, 3, 'Sweet, salted or both'),
  d('masala-chai', 'Masala Chai', 'Drinks', 'bar', 60, 12, true, 8, 5, 'Assam tea with ginger and cardamom'),
  d('cold-coffee', 'Cold Coffee', 'Drinks', 'bar', 180, 52, true, 5, 4, 'Blended with vanilla ice cream'),
];

const INGREDIENTS: [string, 'KG' | 'L' | 'PIECE', number, number, number][] = [
  // name, unit, cost, stock, reorder level
  ['Chicken', 'KG', 240, 46, 20], ['Mutton', 'KG', 720, 9, 12], ['Paneer', 'KG', 340, 18, 10], ['Prawns', 'KG', 680, 5, 3],
  ['Basmati rice', 'KG', 118, 62, 25], ['Refined flour', 'KG', 42, 55, 20], ['Whole wheat flour', 'KG', 38, 32, 15], ['Black lentils', 'KG', 124, 14, 6],
  ['Tomato', 'KG', 34, 28, 15], ['Onion', 'KG', 29, 44, 20], ['Butter', 'KG', 520, 7, 8], ['Fresh cream', 'L', 210, 11, 6],
  ['Milk', 'L', 58, 36, 20], ['Yoghurt', 'KG', 72, 16, 8], ['Mint', 'KG', 90, 2.4, 1], ['Lemon', 'PIECE', 4, 140, 60], ['Mozzarella', 'KG', 460, 4, 3], ['Cola 300 ml', 'PIECE', 38, 96, 48],
];
const RECIPES: Record<string, [string, number][]> = {
  'paneer-tikka': [['Paneer', 0.18], ['Yoghurt', 0.06]],
  'chicken-65': [['Chicken', 0.22], ['Yoghurt', 0.04]],
  margherita: [['Refined flour', 0.18], ['Mozzarella', 0.11], ['Tomato', 0.12]],
  'butter-chicken': [['Chicken', 0.24], ['Butter', 0.05], ['Fresh cream', 0.06], ['Tomato', 0.18]],
  mojito: [['Mint', 0.012], ['Lemon', 1]],
  cola: [['Cola 300 ml', 1]],
  'murgh-tikka': [['Chicken', 0.26], ['Yoghurt', 0.06]],
  'seekh-kebab': [['Mutton', 0.2], ['Onion', 0.05]],
  'dal-makhani': [['Black lentils', 0.09], ['Butter', 0.03], ['Fresh cream', 0.03]],
  'paneer-makhani': [['Paneer', 0.17], ['Butter', 0.03], ['Tomato', 0.16], ['Fresh cream', 0.05]],
  'kadhai-paneer': [['Paneer', 0.17], ['Onion', 0.1], ['Tomato', 0.1]],
  'rogan-josh': [['Mutton', 0.26], ['Yoghurt', 0.05], ['Onion', 0.1]],
  'prawn-curry': [['Prawns', 0.2], ['Onion', 0.08]],
  'butter-naan': [['Refined flour', 0.1], ['Butter', 0.012]],
  'garlic-naan': [['Refined flour', 0.1], ['Butter', 0.01]],
  'tandoori-roti': [['Whole wheat flour', 0.09]],
  'jeera-rice': [['Basmati rice', 0.12], ['Butter', 0.01]],
  'chicken-biryani': [['Basmati rice', 0.16], ['Chicken', 0.2], ['Onion', 0.08]],
  'veg-biryani': [['Basmati rice', 0.16], ['Onion', 0.08], ['Mint', 0.004]],
  'mutton-biryani': [['Basmati rice', 0.16], ['Mutton', 0.22], ['Onion', 0.08]],
  'gulab-jamun': [['Milk', 0.12]], rasmalai: [['Milk', 0.25]], kulfi: [['Milk', 0.22], ['Fresh cream', 0.03]],
  lassi: [['Yoghurt', 0.18], ['Milk', 0.05]], 'lime-soda': [['Lemon', 1]], 'masala-chai': [['Milk', 0.1]], 'cold-coffee': [['Milk', 0.18]],
};
const GUESTS = ['Aarav Mehta', 'Ishita Rao', 'Kabir Anand', 'Meera Iyer', 'Rohan Kapoor', 'Sana Qureshi', 'Vikram Shetty', 'Ananya Das', 'Farhan Ali', 'Priya Nair', 'Dev Malhotra', 'Zoya Khan', 'Arjun Reddy', 'Nisha Verma', 'Kunal Bose', 'Tara Pillai', 'Yash Agarwal', 'Diya Chawla', 'Imran Sheikh', 'Leela Menon', 'Neel Joshi', 'Ritika Sen', 'Sameer Kulkarni', 'Aditi Ghosh', 'Harsh Vardhan', 'Maya Fernandes', 'Omkar Patil', 'Pooja Bhatt', 'Rahul Saxena', 'Simran Gill', 'Tanvi Desai', 'Uday Rathore', 'Varun Khanna', 'Wasim Ansari', 'Kavya Hegde', 'Nikhil Jain'];
const COMMENTS: Record<number, string[]> = {
  5: ['Best dal makhani in the city.', 'Biryani was perfect and service was quick.', 'Lovely evening, we will be back.', ''],
  4: ['Great food, the wait was a little long.', 'Kebabs were excellent. Music slightly loud.', ''],
  3: ['Food was good but the starters came with the mains.', 'Average this time, usually better.'],
  2: ['Waited 40 minutes for our order.', 'Naan arrived cold.'],
  1: ['Wrong dish served and no one apologised.'],
};
const STREETS = ['14, Lake View Road', 'Flat 302, Palm Residency', '7B, MG Road', '21, Church Street', 'C-9, Green Park', '88, Hill Road'];
// Share of a day's orders per local hour.
const HOURS: [number, number][] = [[11, 3], [12, 9], [13, 14], [14, 10], [15, 4], [16, 3], [17, 4], [18, 7], [19, 13], [20, 17], [21, 15], [22, 7], [23, 1]];
const WEEKDAY = [1.35, 0.78, 0.84, 0.9, 0.96, 1.24, 1.42]; // Sunday first

export interface DemoBranch {
  prefix: string; // ids are `${prefix}-…`
  branchId: string;
  days: number;
  ordersPerDay: number;
  dishes?: number;
  tables: number;
  staff: { managerId: string; waiters: string[]; cashierId: string; riders: string[]; all: string[] };
  /** Expenses, feedback, offers and the other paid modules. */
  full: boolean;
}

export async function seedDemoBranch(prisma: PrismaClient, b: DemoBranch) {
  const id = (s: string) => `${b.prefix}-${s}`;
  const rand = randomFrom([...b.prefix].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261));
  const pick = <T,>(list: readonly T[]): T => list[Math.floor(rand() * list.length)];
  const weighted = <T,>(list: readonly T[], weight: (t: T) => number): T => {
    let at = rand() * list.reduce((s, x) => s + weight(x), 0);
    for (const x of list) if ((at -= weight(x)) < 0) return x;
    return list[list.length - 1];
  };
  const { branchId, staff } = b;
  const dishes = DISHES.slice(0, b.dishes ?? DISHES.length);

  // ---- menu, stations, tables (upserts: the base seed made a few already) ----
  const stations: Record<Station, string> = { main: id('station-main'), tandoor: id('station-tandoor'), bar: id('station-bar') };
  for (const [key, name] of [['main', 'Main Kitchen'], ['tandoor', 'Tandoor'], ['bar', 'Bar']] as const) {
    await prisma.kitchenStation.upsert({ where: { id: stations[key] }, update: {}, create: { id: stations[key], branchId, name } });
  }
  const catId = (name: string) => id(`cat-${name.toLowerCase().replace(/[^a-z]+/g, '-')}`);
  for (const [i, name] of CATS.entries()) {
    await prisma.menuCategory.upsert({ where: { id: catId(name) }, update: { sortOrder: i }, create: { id: catId(name), branchId, name, sortOrder: i } });
  }
  const itemId = (key: string) => id(`item-${key}`);
  for (const [i, dish] of dishes.entries()) {
    const data = { categoryId: catId(dish.cat), stationId: stations[dish.station], description: dish.desc, costPrice: dish.cost, prepTimeMinutes: dish.prep, spiceLevel: dish.spice ?? ('NONE' as const), sortOrder: i, sku: `D${String(i + 1).padStart(3, '0')}` };
    await prisma.menuItem.upsert({
      where: { id: itemId(dish.key) },
      update: data,
      create: { ...data, id: itemId(dish.key), branchId, name: dish.name, price: dish.price, taxRatePercent: dish.tax, isVeg: dish.veg },
    });
  }
  if (dishes.some((x) => x.key === 'margherita')) {
    const group = await prisma.modifierGroup.upsert({
      where: { id: id('mg-crust') }, update: {},
      create: { id: id('mg-crust'), branchId, name: 'Crust', minSelect: 1, maxSelect: 1, isRequired: true, modifiers: { create: [{ name: 'Thin crust', isDefault: true }, { name: 'Pan crust', sortOrder: 1 }, { name: 'Cheese burst', priceAdjustment: 60, sortOrder: 2 }] } },
    });
    const link = { menuItemId: itemId('margherita'), modifierGroupId: group.id };
    if (!(await prisma.menuItemModifierGroup.findFirst({ where: link }))) await prisma.menuItemModifierGroup.create({ data: link });
  }
  const floors = [['floor', 'Ground Floor'], ['floor-terrace', 'Terrace']] as const;
  for (const [key, name] of floors.slice(0, b.tables > 10 ? 2 : 1)) {
    await prisma.floor.upsert({ where: { id: id(key) }, update: {}, create: { id: id(key), branchId, name } });
  }
  const tableIds: string[] = [];
  for (let n = 1; n <= b.tables; n++) {
    const terrace = n > 10;
    const slot = terrace ? n - 11 : n - 1;
    const floorId = id(terrace ? 'floor-terrace' : 'floor');
    const table = await prisma.table.upsert({
      where: { floorId_number: { floorId, number: String(n) } },
      update: { assignedWaiterId: staff.waiters[n % staff.waiters.length] ?? null },
      create: {
        floorId, number: String(n), name: `Table ${n}`, capacity: [2, 4, 4, 6][n % 4],
        shape: n % 3 === 0 ? 'round' : 'square', posX: (slot % 4) * 120 + 20, posY: Math.floor(slot / 4) * 120 + 20,
        assignedWaiterId: staff.waiters[n % staff.waiters.length] ?? null,
      },
    });
    tableIds.push(table.id);
  }

  // ---- guests ----
  const now = Date.now();
  const guests = GUESTS.map((name, i) => ({
    id: id(`guest-${i}`), branchId, name,
    phone: `90000${String(10000 + i * 37 + b.prefix.length * 1000).slice(-5)}`,
    email: `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`,
    birthday: new Date(Date.UTC(1978 + (i % 24), 0, 1) + Math.floor(rand() * 365) * DAY),
    anniversary: i % 3 === 0 ? new Date(Date.UTC(2012, 0, 1) + Math.floor(rand() * 365) * DAY) : null,
  }));
  // Someone always has a birthday this week, whatever day the demo is shown.
  const soon = new Date(now + 2 * DAY);
  guests[3].birthday = new Date(Date.UTC(1991, soon.getUTCMonth(), soon.getUTCDate()));
  await prisma.customer.createMany({ data: guests, skipDuplicates: true });

  // ---- trading history ----
  const today = Math.floor((now + IST) / DAY); // local day number
  const orders: any[] = [], items: any[] = [], kots: any[] = [], kotItems: any[] = [], payments: any[] = [], refunds: any[] = [], audits: any[] = [], feedback: any[] = [], deliveries: any[] = [], points = new Map<string, number>();
  const cashByDay = new Map<number, number>();
  const cardByDay = new Map<number, number>();
  const upiByDay = new Map<number, number>();

  let lastSeq = 0; // of today, once the loop ends
  for (let back = b.days; back >= 0; back--) {
    const day = today - back;
    const date = new Date(day * DAY);
    const growth = 1 + (0.22 * (b.days - back)) / b.days;
    const count = Math.round(b.ordersPerDay * WEEKDAY[date.getUTCDay()] * growth * (0.88 + rand() * 0.24));
    const times = Array.from({ length: count }, () => day * DAY - IST + weighted(HOURS, (h) => h[1])[0] * 3_600_000 + Math.floor(rand() * 3_600_000)).sort((x, y) => x - y);
    let seq = 0;
    lastSeq = 0;
    for (const t of times) {
      if (t > now - 45 * 60_000) break; // today is still being lived
      seq++;
      lastSeq = seq;
      const oid = id(`o-${day}-${seq}`);
      const type = weighted([['DINE_IN', 58], ['TAKEAWAY', 18], ['QR_ORDER', b.full ? 14 : 0], ['DELIVERY', b.full ? 10 : 0]] as const, (x) => x[1])[0];
      const cancelled = rand() < 0.022;
      const guestCount = type === 'DINE_IN' || type === 'QR_ORDER' ? 1 + Math.floor(rand() * 5) : null;
      const wanted = Math.max(2, (guestCount ?? 2) + Math.floor(rand() * 2));
      const chosen = new Map<string, number>();
      for (let k = 0; k < wanted; k++) {
        const dish = weighted(dishes, (x) => x.weight);
        chosen.set(dish.key, (chosen.get(dish.key) ?? 0) + (dish.cat === 'Breads' ? 1 + Math.floor(rand() * 3) : 1));
      }
      const lines = [...chosen].map(([key, quantity], n) => {
        const dish = dishes.find((x) => x.key === key)!;
        return { dish, quantity, id: `${oid}-i${n}`, total: dish.price * quantity };
      });
      const subtotal = round2(lines.reduce((s, l) => s + l.total, 0));
      const discount = !cancelled && rand() < 0.07 ? round2(subtotal * pick([0.05, 0.1, 0.1, 0.15, 0.2])) : 0;
      const share = subtotal ? (subtotal - discount) / subtotal : 1;
      const tax = round2(lines.reduce((s, l) => s + (l.total * share) - (l.total * share) / (1 + l.dish.tax / 100), 0));
      const tip = !cancelled && type === 'DINE_IN' && rand() < 0.16 ? pick([20, 50, 50, 100]) : 0;
      const total = round2(subtotal - discount + tip);
      // Early guests drift away and a core of regulars stays: that is what
      // makes the win-back list worth looking at.
      const guest = rand() < 0.42 ? guests[Math.floor(rand() ** 1.8 * guests.length)] : null;
      const lapsed = guest && guests.indexOf(guest) % 5 === 4 && back < 38;
      const customerId = guest && !lapsed ? guest.id : null;
      const createdById = pick(staff.waiters);
      const billedAt = new Date(Math.min(now - 60_000, t + (type === 'DINE_IN' ? 35 + rand() * 45 : 12 + rand() * 20) * 60_000));
      const local = date.toISOString().slice(0, 10).replace(/-/g, '');
      orders.push({
        id: oid, branchId, orderNumber: `${local}-${String(seq).padStart(4, '0')}`, type, status: cancelled ? 'CANCELLED' : 'PAID',
        tableId: guestCount ? pick(tableIds) : null, guestCount, guestName: type === 'QR_ORDER' ? pick(GUESTS).split(' ')[0] : null, customerId, createdById,
        subtotal, discountAmount: discount, taxAmount: tax, tipAmount: tip, totalAmount: cancelled ? subtotal : total,
        createdAt: new Date(t), billedAt: cancelled ? null : billedAt, publicToken: null as string | null,
      });
      for (const l of lines) items.push({ id: l.id, orderId: oid, menuItemId: itemId(l.dish.key), nameSnapshot: l.dish.name, unitPriceSnapshot: l.dish.price, taxRateSnapshot: l.dish.tax, quantity: l.quantity, lineTotal: l.total, status: cancelled ? 'CANCELLED' : 'SERVED' });
      let ticket = 0;
      for (const station of ['main', 'tandoor', 'bar'] as Station[]) {
        const mine = lines.filter((l) => l.dish.station === station);
        if (!mine.length) continue;
        ticket++;
        const ready = t + (Math.max(...mine.map((l) => l.dish.prep)) * (0.7 + rand() * 0.8)) * 60_000;
        const cooked = !cancelled || rand() < 0.45;
        const kid = `${oid}-k${ticket}`;
        kots.push({ id: kid, orderId: oid, stationId: stations[station], ticketNumber: `${local}-${String(seq).padStart(4, '0')}-${ticket}`, status: cancelled ? 'CANCELLED' : 'SERVED', createdAt: new Date(t), acceptedAt: cooked ? new Date(t + 60_000) : null, readyAt: cancelled ? null : new Date(ready), servedAt: cancelled ? null : new Date(ready + 120_000) });
        for (const l of mine) kotItems.push({ id: `${kid}-${l.id}`, kotId: kid, orderItemId: l.id, status: cancelled ? 'CANCELLED' : 'SERVED' });
      }
      if (cancelled) {
        audits.push({ id: id(`a-${day}-${seq}`), userId: createdById, action: 'order.cancelled', entity: 'Order', entityId: oid, createdAt: new Date(t + 9 * 60_000) });
        continue;
      }
      const method = weighted([['UPI', 54], ['CARD', 24], ['CASH', 22]] as const, (x) => x[1])[0];
      payments.push({ id: `${oid}-p`, orderId: oid, method, amount: total, createdAt: billedAt });
      const bucket = method === 'CASH' ? cashByDay : method === 'CARD' ? cardByDay : upiByDay;
      bucket.set(day, (bucket.get(day) ?? 0) + total);
      if (customerId) points.set(customerId, (points.get(customerId) ?? 0) + Math.floor(total / 100));
      if (rand() < 0.008) refunds.push({ id: `${oid}-r`, orderId: oid, amount: lines[0].total, method, reason: pick(['Dish returned', 'Wrong item served', 'Billed twice']), createdById: staff.cashierId, createdAt: new Date(billedAt.getTime() + 5 * 60_000) });
      if (b.full && rand() < 0.06) {
        const rating = weighted([[5, 52], [4, 28], [3, 11], [2, 6], [1, 3]] as const, (x) => x[1])[0];
        const near = () => Math.min(5, Math.max(1, rating + Math.floor(rand() * 3) - 1));
        orders[orders.length - 1].publicToken = `${oid}-bill`;
        feedback.push({ id: `${oid}-f`, branchId, orderId: oid, rating, food: near(), service: near(), ambience: near(), comment: pick(COMMENTS[rating]) || null, guestName: pick(GUESTS), createdAt: new Date(billedAt.getTime() + 20 * 60_000), resolvedAt: rating <= 2 && back > 6 ? new Date(billedAt.getTime() + DAY) : null, resolvedNote: rating <= 2 && back > 6 ? 'Called the guest and offered a dessert on the next visit' : null });
      }
      if (type === 'DELIVERY') {
        const channel = pick(['DIRECT', 'ZOMATO', 'SWIGGY', 'SWIGGY', 'WEBSITE']);
        deliveries.push({ id: `${oid}-d`, orderId: oid, channel, channelRef: channel === 'ZOMATO' || channel === 'SWIGGY' ? `${channel[0]}${100000 + Math.floor(rand() * 899999)}` : null, contactName: pick(GUESTS), contactPhone: '9000012345', address: pick(STREETS), status: 'DELIVERED', riderId: staff.riders.length ? pick(staff.riders) : null, createdAt: new Date(t), assignedAt: new Date(t + 14 * 60_000), pickedUpAt: new Date(t + 20 * 60_000), deliveredAt: new Date(t + 42 * 60_000) });
      }
    }
  }
  const bulk = async (model: { createMany(a: { data: any[]; skipDuplicates: boolean }): Promise<unknown> }, rows: any[]) => {
    for (let i = 0; i < rows.length; i += 2000) await model.createMany({ data: rows.slice(i, i + 2000), skipDuplicates: true });
  };
  await bulk(prisma.order, orders);
  await bulk(prisma.orderItem, items);
  await bulk(prisma.kot, kots);
  await bulk(prisma.kotItem, kotItems);
  await bulk(prisma.payment, payments);
  await bulk(prisma.refund, refunds);
  const { restaurantId } = await prisma.branch.findUniqueOrThrow({ where: { id: branchId }, select: { restaurantId: true } });
  await bulk(prisma.auditLog, audits.map((a) => ({ ...a, restaurantId })));
  for (const [cid, p] of points) await prisma.customer.update({ where: { id: cid }, data: { loyaltyPoints: p } });

  // ---- till shifts ----
  const shifts: any[] = [];
  for (let back = Math.min(b.days, 40); back >= 1; back--) {
    const day = today - back;
    const cash = round2(cashByDay.get(day) ?? 0);
    const paidOut = rand() < 0.4 ? pick([150, 300, 450]) : 0;
    const expected = round2(5000 + cash - paidOut);
    const diff = rand() < 0.72 ? 0 : pick([-10, -20, -50, -120, -240, 10, 20, 40]);
    shifts.push({ id: id(`shift-${day}`), branchId, openedById: staff.cashierId, closedById: staff.cashierId, openedAt: new Date(day * DAY - IST + 10.5 * 3_600_000), closedAt: new Date(day * DAY - IST + 23.8 * 3_600_000), status: 'CLOSED' as const, startingCash: 5000, cashSales: cash, cardSales: round2(cardByDay.get(day) ?? 0), upiSales: round2(upiByDay.get(day) ?? 0), paidOut, expectedCash: expected, actualCash: expected + diff, cashDifference: diff });
  }
  await bulk(prisma.registerShift, shifts);

  // ---- tables in service right now ----
  const live: { status: 'NEW' | 'PREPARING' | 'READY'; minutes: number; keys: string[]; type: 'DINE_IN' | 'TAKEAWAY'; table?: number }[] = [
    { status: 'NEW', minutes: 3, type: 'DINE_IN', table: 2, keys: ['paneer-tikka', 'butter-naan', 'mojito'] },
    { status: 'PREPARING', minutes: 12, type: 'DINE_IN', table: 4, keys: ['butter-chicken', 'chicken-65', 'cola'] },
    { status: 'PREPARING', minutes: 26, type: 'DINE_IN', table: 6, keys: ['margherita', 'mojito'] },
    { status: 'READY', minutes: 18, type: 'TAKEAWAY', keys: ['chicken-65', 'cola'] },
    { status: 'PREPARING', minutes: 7, type: 'TAKEAWAY', keys: ['butter-chicken', 'paneer-tikka'] },
  ];
  for (const [n, l] of live.entries()) {
    const lines = l.keys.map((k) => dishes.find((x) => x.key === k)).filter((x): x is Dish => Boolean(x));
    const at = new Date(now - l.minutes * 60_000);
    const subtotal = lines.reduce((s, x) => s + x.price, 0);
    const oid = id(`live-${n}`);
    const number = `${new Date(today * DAY).toISOString().slice(0, 10).replace(/-/g, '')}-${String(++lastSeq).padStart(4, '0')}`;
    const tableId = l.table && l.table <= b.tables ? tableIds[l.table - 1] : null;
    await prisma.order.create({ data: { id: oid, branchId, orderNumber: number, type: l.type, status: 'OPEN', tableId, guestCount: tableId ? 2 + n : null, createdById: pick(staff.waiters), subtotal, totalAmount: subtotal, taxAmount: round2(lines.reduce((s, x) => s + x.price - x.price / (1 + x.tax / 100), 0)), createdAt: at } });
    if (tableId) await prisma.table.update({ where: { id: tableId }, data: { status: 'OCCUPIED', statusSince: at } });
    for (const [s, station] of (['main', 'tandoor', 'bar'] as Station[]).entries()) {
      const mine = lines.filter((x) => x.station === station);
      if (!mine.length) continue;
      await prisma.kot.create({ data: { id: `${oid}-k${s}`, orderId: oid, stationId: stations[station], ticketNumber: `${number}-${s + 1}`, status: l.status, createdAt: at, acceptedAt: l.status === 'NEW' ? null : new Date(at.getTime() + 60_000), readyAt: l.status === 'READY' ? new Date(now - 4 * 60_000) : null } });
      for (const x of mine) {
        const iid = `${oid}-${x.key}`;
        await prisma.orderItem.create({ data: { id: iid, orderId: oid, menuItemId: itemId(x.key), nameSnapshot: x.name, unitPriceSnapshot: x.price, taxRateSnapshot: x.tax, quantity: 1, lineTotal: x.price, status: l.status, kotItems: { create: { id: `${iid}-k`, kotId: `${oid}-k${s}`, status: l.status } } } });
      }
    }
  }
  await prisma.registerShift.create({ data: { id: id('shift-open'), branchId, openedById: staff.cashierId, startingCash: 5000, expectedCash: round2(5000 + (cashByDay.get(today) ?? 0)), cashSales: round2(cashByDay.get(today) ?? 0), cardSales: round2(cardByDay.get(today) ?? 0), upiSales: round2(upiByDay.get(today) ?? 0) } });

  if (!b.full) return orders.length;

  // ---- paid modules ----
  await bulk(prisma.feedback, feedback);
  await bulk(prisma.delivery, deliveries);
  for (const [name, unit, cost, stock, reorder] of INGREDIENTS) {
    const iid = id(`ing-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`);
    await prisma.ingredient.create({ data: { id: iid, branchId, name, unit, costPerUnit: cost, currentStock: stock, reorderLevel: reorder, stockBatches: { create: { branchId, batchNumber: 'OPENING', quantityReceived: stock, quantityRemaining: stock, unitCost: cost } }, stockMovements: { create: { branchId, type: 'RECEIPT', quantity: stock, note: 'Opening stock', createdById: staff.managerId } } } });
  }
  const ing = (name: string) => id(`ing-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`);
  await bulk(prisma.recipeIngredient, dishes.flatMap((x) => (RECIPES[x.key] ?? []).map(([name, quantity]) => ({ menuItemId: itemId(x.key), ingredientId: ing(name), quantity }))));
  await prisma.supplier.createMany({ data: [['Fresh Valley Produce', 'Suresh'], ['Coastal Meats', 'Joseph'], ['Amrit Dairy', 'Harpreet']].map(([name, contactName], i) => ({ id: id(`supplier-${i}`), branchId, name, contactName, phone: `900002200${i}` })) });
  await bulk(prisma.wasteLog, Array.from({ length: 16 }, (_, i) => {
    const [name, , cost] = pick(INGREDIENTS);
    return { id: id(`waste-${i}`), branchId, ingredientId: ing(name), quantity: round2(0.3 + rand() * 2.2), reason: pick(['EXPIRED', 'SPOILED', 'PREP_ERROR', 'OVER_PRODUCTION'] as const), unitCostAtWaste: cost, createdById: staff.managerId, createdAt: new Date(now - Math.floor(rand() * 45) * DAY) };
  }));

  const scale = b.ordersPerDay / 40;
  const expenses: any[] = [];
  for (let back = b.days; back >= 0; back--) {
    const at = new Date((today - back) * DAY - IST + 11 * 3_600_000);
    if (at.getTime() > now) continue;
    const dom = new Date((today - back) * DAY).getUTCDate();
    const add = (category: string, vendor: string, amount: number, paymentMethod: string) => expenses.push({ id: id(`exp-${expenses.length}`), branchId, category, vendor, amount: Math.round(amount * scale), paymentMethod, spentAt: at, createdById: staff.managerId });
    if (dom === 1) { add('Rent', 'Landlord', 125000, 'BANK_TRANSFER'); add('Salaries', 'Staff payroll', 238000, 'BANK_TRANSFER'); }
    if (dom === 7) add('Utilities', 'Electricity board', 27400, 'UPI');
    if (dom === 12) add('Marketing', 'Instagram ads', 9000, 'CARD');
    if (dom % 9 === 0) add('Gas & fuel', 'Gas agency', 7200, 'UPI');
    if (dom === 18) add('Maintenance', 'AC servicing', 4500, 'CASH');
  }
  await bulk(prisma.expense, expenses);

  await prisma.offer.createMany({ data: [
    { id: id('offer-happy'), branchId, code: 'HAPPY20', name: 'Happy hour: 20% off', type: 'PERCENT', value: 20, maxDiscount: 300, startTime: '16:00', endTime: '19:00', daysOfWeek: [1, 2, 3, 4] },
    { id: id('offer-welcome'), branchId, code: 'WELCOME100', name: '₹100 off your first visit', type: 'FLAT', value: 100, minOrder: 600, usageLimit: 500 },
    { id: id('offer-weekend'), branchId, code: 'FEAST15', name: 'Weekend feast: 15% off above ₹2,000', type: 'PERCENT', value: 15, minOrder: 2000, maxDiscount: 600, daysOfWeek: [0, 6] },
  ] });
  await prisma.reservation.createMany({ data: Array.from({ length: 7 }, (_, i) => ({ id: id(`res-${i}`), branchId, customerName: GUESTS[i * 4], phone: `90000330${10 + i}`, guestCount: 2 + (i % 5), reservedAt: new Date((today + Math.floor(i / 3)) * DAY - IST + (19 + (i % 3)) * 3_600_000), tableId: tableIds[(i * 2) % tableIds.length], status: i % 2 ? ('CONFIRMED' as const) : ('RESERVED' as const), specialRequests: i === 1 ? 'Birthday, please keep a candle ready' : null })) });
  await prisma.waitlistEntry.createMany({ data: [['Reyansh', 4, 20], ['Alia', 2, 10]].map(([name, size, wait], i) => ({ id: id(`wait-${i}`), branchId, customerName: name as string, partySize: size as number, quotedWaitMinutes: wait as number, createdAt: new Date(now - (i + 1) * 6 * 60_000) })) });
  await prisma.giftCard.createMany({ data: [1000, 2500].map((v, i) => ({ id: id(`gift-${i}`), branchId, code: `${b.prefix.toUpperCase()}-GIFT-${i + 1}`, initialValue: v, balance: v, customerId: guests[i].id })), skipDuplicates: true });

  const attendance: any[] = [];
  for (const [n, userId] of staff.all.entries()) {
    await prisma.user.update({ where: { id: userId }, data: { hourlyRate: [180, 95, 140, 90, 110, 85][n % 6] } });
    for (let back = 28; back >= 1; back--) {
      if (rand() < 0.15) continue;
      const start = (today - back) * DAY - IST + (10.5 + rand() * 0.6) * 3_600_000;
      attendance.push({ id: id(`att-${n}-${back}`), branchId, userId, clockIn: new Date(start), clockOut: new Date(start + (8 + rand() * 2) * 3_600_000) });
    }
    if (n < 4) attendance.push({ id: id(`att-${n}-now`), branchId, userId, clockIn: new Date(now - (60 + n * 13) * 60_000), clockOut: null });
  }
  await bulk(prisma.attendanceEntry, attendance);

  // Two deliveries on the board now.
  for (const [n, status] of (['PENDING', 'ASSIGNED'] as const).entries()) {
    const dish = dishes[22 % dishes.length];
    const oid = id(`live-d${n}`);
    const orderNumber = `${new Date(today * DAY).toISOString().slice(0, 10).replace(/-/g, '')}-${String(++lastSeq).padStart(4, '0')}`;
    await prisma.order.create({
      data: {
        id: oid, branchId, orderNumber, type: 'DELIVERY', status: 'OPEN', createdById: staff.cashierId, subtotal: dish.price, totalAmount: dish.price, taxAmount: round2(dish.price - dish.price / 1.05), createdAt: new Date(now - 14 * 60_000),
        items: { create: { id: `${oid}-i`, menuItemId: itemId(dish.key), nameSnapshot: dish.name, unitPriceSnapshot: dish.price, taxRateSnapshot: dish.tax, quantity: 1, lineTotal: dish.price, status: 'READY' } },
        delivery: { create: { channel: n ? 'SWIGGY' : 'DIRECT', channelRef: n ? 'S482913' : null, contactName: GUESTS[8 + n], contactPhone: '9000054321', address: STREETS[n], landmark: 'Near the park', status, riderId: status === 'ASSIGNED' ? (staff.riders[0] ?? null) : null, assignedAt: status === 'ASSIGNED' ? new Date() : null } },
      },
    });
    await prisma.kot.create({ data: { id: `${oid}-k`, orderId: oid, stationId: stations[dish.station], ticketNumber: `${orderNumber}-1`, status: 'READY', createdAt: new Date(now - 14 * 60_000), acceptedAt: new Date(now - 13 * 60_000), readyAt: new Date(now - 3 * 60_000), items: { create: { orderItemId: `${oid}-i`, status: 'READY' } } } });
  }
  await prisma.branch.update({ where: { id: branchId }, data: { upiVpa: 'demo-restaurant@upi', receiptFooter: 'Thank you! See you again soon.' } });
  return orders.length;
}
