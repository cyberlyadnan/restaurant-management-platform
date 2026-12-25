import { addDays, dayRange, minutesOfDay, startOfDay } from '../common/time';
import { periodEnd } from './billing/plan-pricing';
import { daysUntilAnnual, segmentOf } from './engagement/segments';
import { forecastDays } from './insights/forecast';
import { classifyMenu } from './insights/menu-matrix';
import { offerDiscount, offerProblem } from './offers/offers.service';
import { isLanAddress } from './printing/network-printer';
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
