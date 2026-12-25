import { eventTotals } from '@nodedr-restaurant/types';
import { addDays, dayRange, minutesOfDay, startOfDay } from '../common/time';
import { periodEnd } from './billing/plan-pricing';
import { daysUntilAnnual, segmentOf } from './engagement/segments';
import { forecastDays } from './insights/forecast';
import { classifyMenu } from './insights/menu-matrix';
import { offerDiscount, offerProblem } from './offers/offers.service';
import { isLanAddress } from './printing/network-printer';
import { ageing } from './house-accounts/ageing';
import { membershipDiscount } from './memberships/memberships.service';
import { overlaps, shiftHours } from './roster/roster-math';
import { siteOpen } from './storefront/site-hours';
import { voucherLines } from './tax-filing/tally';
import { toCsv } from './reports/reports.service';

const TZ = 'Asia/Kolkata';
const at = (iso: string) => new Date(iso);

describe('restaurant-local time', () => {
  it('starts the day at local midnight', () => {
    expect(startOfDay('2026-03-10', TZ).toISOString()).toBe(
      '2026-03-09T18:30:00.000Z',
    );
    expect(startOfDay('2026-03-08', 'America/New_York').toISOString()).toBe(
      '2026-03-08T05:00:00.000Z',
    );
    expect(startOfDay('2026-03-09', 'America/New_York').toISOString()).toBe(
      '2026-03-09T04:00:00.000Z',
    );
    expect(minutesOfDay(at('2026-03-10T00:15:00Z'), TZ)).toBe(345);
  });
  it('orders and caps ranges', () => {
    expect(dayRange(TZ, '2026-02-10', '2026-02-01')).toMatchObject({
      from: '2026-02-01',
      to: '2026-02-10',
      days: 10,
    });
    expect(dayRange(TZ, '2020-01-01', '2026-01-01').days).toBe(366);
  });
});

describe('offers', () => {
  const offer = {
    isActive: true,
    startsAt: null,
    endsAt: null,
    daysOfWeek: [5],
    startTime: '22:00',
    endTime: '02:00',
    usageLimit: null,
    usedCount: 0,
    minOrder: 0,
  };
  it('keeps Friday’s late happy hour open after midnight', () => {
    expect(offerProblem(offer, 100, at('2026-03-13T17:00:00Z'), TZ)).toBeNull(); // Fri 22:30
    expect(offerProblem(offer, 100, at('2026-03-13T19:30:00Z'), TZ)).toBeNull(); // Sat 01:00
    expect(offerProblem(offer, 100, at('2026-03-14T17:00:00Z'), TZ)).toMatch(
      /not available today/,
    );
    expect(offerProblem(offer, 100, at('2026-03-13T12:00:00Z'), TZ)).toMatch(
      /22:00/,
    );
  });
  it('caps the discount and never exceeds the bill', () => {
    expect(
      offerDiscount({ type: 'PERCENT', value: 20, maxDiscount: 50 }, 1000),
    ).toBe(50);
    expect(
      offerDiscount({ type: 'FLAT', value: 500, maxDiscount: null }, 300),
    ).toBe(300);
  });
});

it('grades dishes and leaves uncosted ones ungraded', () => {
  const dish = (
    id: string,
    quantity: number,
    price: number,
    costPrice: number | null,
  ) => ({
    id,
    name: id,
    category: 'c',
    quantity,
    revenue: price * quantity,
    costPrice,
    taxRatePercent: 0,
  });
  const { items } = classifyMenu([
    dish('star', 100, 300, 100),
    dish('horse', 100, 100, 60),
    dish('puzzle', 5, 400, 100),
    dish('low', 5, 80, 60),
    dish('unknown', 50, 100, null),
  ]);
  expect(Object.fromEntries(items.map((i) => [i.id, i.class]))).toEqual({
    star: 'STAR',
    horse: 'WORKHORSE',
    puzzle: 'PUZZLE',
    low: 'LOW',
    unknown: 'NO_COST',
  });
});

it('forecasts from the same weekday and ignores today', () => {
  const today = '2026-03-10';
  const history = new Map([
    [addDays(today, -6), 100],
    [addDays(today, -13), 100],
    [today, 9999],
  ]);
  const [tomorrow] = forecastDays(history, addDays(today, -15), today);
  expect(tomorrow).toMatchObject({
    day: '2026-03-11',
    samples: 2,
    expected: 100,
  });
  expect(forecastDays(history, addDays(today, -15), today)[6].expected).toBe(0);
});

it('groups guests and counts days to a birthday across New Year', () => {
  const now = at('2026-03-10T00:00:00Z');
  expect(segmentOf(9, at('2026-03-01T00:00:00Z'), now)).toBe('CHAMPION');
  expect(segmentOf(9, at('2026-01-20T00:00:00Z'), now)).toBe('AT_RISK');
  expect(segmentOf(9, at('2025-10-01T00:00:00Z'), now)).toBe('LOST');
  expect(daysUntilAnnual(at('1990-01-02T00:00:00Z'), '2026-12-30')).toBe(3);
});

it('ends a month-long plan on the last day of a short month', () => {
  expect(periodEnd(at('2026-01-31T10:00:00Z'), 'MONTHLY').toISOString()).toBe(
    '2026-02-28T10:00:00.000Z',
  );
});

it('allows only local network printer addresses', () => {
  expect(['192.168.1.5', '10.0.0.9', '172.16.4.4'].every(isLanAddress)).toBe(
    true,
  );
  expect(
    [
      '8.8.8.8',
      '169.254.169.254',
      'localhost',
      '172.32.0.1',
      '192.168.1.999',
    ].some(isLanAddress),
  ).toBe(false);
});

it('neutralises spreadsheet formulas in exports', () => {
  expect(toCsv(['a'], [['=cmd()'], ['x, "y"'], [-5]])).toBe(
    '\ufeffa\r\n\'=cmd()\r\n"x, ""y"""\r\n-5\r\n',
  );
});

describe('advanced modules', () => {
  const evening = { opensAt: '18:00', closesAt: '02:00', closedDays: [6] }; // shut on Saturday
  it('keeps an evening that runs past midnight on the day it started', () => {
    // 2026-03-13 is a Friday
    expect(siteOpen(evening, at('2026-03-13T20:00:00+05:30'), TZ)).toBe(true);
    expect(siteOpen(evening, at('2026-03-14T01:00:00+05:30'), TZ)).toBe(true);
    expect(siteOpen(evening, at('2026-03-14T20:00:00+05:30'), TZ)).toBe(false);
    expect(siteOpen(evening, at('2026-03-15T01:00:00+05:30'), TZ)).toBe(false);
    expect(siteOpen(evening, at('2026-03-13T12:00:00+05:30'), TZ)).toBe(false);
  });
  it('settles the oldest bills first when ageing a balance', () => {
    const now = at('2026-03-31T00:00:00Z');
    const charges = [
      { amount: 100, createdAt: at('2026-01-01T00:00:00Z') },
      { amount: 200, createdAt: at('2026-02-10T00:00:00Z') },
      { amount: 300, createdAt: at('2026-03-20T00:00:00Z') },
    ];
    expect(ageing(550, charges, now)).toEqual({
      days30: 300,
      days60: 200,
      older: 50,
    });
    expect(ageing(300, charges, now)).toEqual({
      days30: 300,
      days60: 0,
      older: 0,
    });
    expect(ageing(0, charges, now)).toEqual({ days30: 0, days60: 0, older: 0 });
  });
  it('caps a membership discount', () => {
    expect(
      membershipDiscount({ discountPercent: 10, maxDiscount: 50 }, 900),
    ).toBe(50);
    expect(
      membershipDiscount({ discountPercent: 10, maxDiscount: null }, 900),
    ).toBe(90);
  });
  it('measures shifts that cross midnight', () => {
    const night = { startTime: '18:00', endTime: '02:00' };
    expect(shiftHours(night)).toBe(8);
    expect(overlaps(night, { startTime: '23:00', endTime: '23:30' })).toBe(
      true,
    );
    expect(overlaps(night, { startTime: '10:00', endTime: '18:00' })).toBe(
      false,
    );
  });
  it('writes Tally vouchers that add up to zero', () => {
    const lines = voucherLines({
      day: '2026-03-01',
      bills: 2,
      tips: 10,
      cgst: 2.38,
      sgst: 2.38,
      received: [{ ledger: 'Cash', amount: 110 }],
      taxable: [{ rate: 5, amount: 95.23 }],
    });
    expect(lines.reduce((sum, l) => sum + l.amount, 0)).toBeCloseTo(0, 5);
    expect(lines.at(-1)).toEqual({ ledger: 'Round Off', amount: 0.01 });
  });
  it('totals a banquet quote', () => {
    expect(
      eventTotals({
        guests: 100,
        discount: 1000,
        taxPercent: 5,
        lines: [
          { name: 'Buffet', rate: 500, quantity: 1, perGuest: true },
          { name: 'Stage', rate: 6000, quantity: 1, perGuest: false },
        ],
      }),
    ).toEqual({ subtotal: 56000, tax: 2750, total: 57750 });
  });
});
