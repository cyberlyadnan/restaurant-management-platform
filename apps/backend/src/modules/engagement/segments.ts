export type GuestSegment = 'NEW' | 'REGULAR' | 'CHAMPION' | 'AT_RISK' | 'LOST';

const DAY = 86_400_000;

/** Which group a guest belongs to, from visit count and days since the last visit. */
export function segmentOf(
  visits: number,
  lastVisit: Date,
  now: Date,
): GuestSegment {
  const idle = (now.getTime() - lastVisit.getTime()) / DAY;
  if (idle > 90) return 'LOST';
  if (idle > 30) return visits >= 2 ? 'AT_RISK' : 'NEW';
  if (visits >= 8) return 'CHAMPION';
  return visits >= 3 ? 'REGULAR' : 'NEW';
}

/** Days until the next yearly occurrence of a date (0 = today). */
export function daysUntilAnnual(date: Date, todayKey: string): number {
  const today = Date.parse(`${todayKey}T00:00:00Z`);
  const year = Number(todayKey.slice(0, 4));
  const next = (y: number) =>
    Date.UTC(y, date.getUTCMonth(), date.getUTCDate());
  const upcoming = next(year) >= today ? next(year) : next(year + 1);
  return Math.round((upcoming - today) / DAY);
}
