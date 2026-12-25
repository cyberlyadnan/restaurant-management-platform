// "Today" for a restaurant is its own calendar day, not the server's: a cloud
// server runs in UTC, so using local midnight would split an Indian dinner
// service across two reports.
const DAY_MS = 86_400_000;

function offsetMs(at: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(at);
  const v = (type: string) => Number(parts.find((p) => p.type === type)!.value);
  const asUtc = Date.UTC(
    v('year'),
    v('month') - 1,
    v('day'),
    v('hour'),
    v('minute'),
    v('second'),
  );
  return asUtc - Math.floor(at.getTime() / 1000) * 1000;
}

/** yyyy-mm-dd of `at` on the restaurant's calendar. */
export function dayKey(at: Date, timeZone: string): string {
  return new Date(at.getTime() + offsetMs(at, timeZone))
    .toISOString()
    .slice(0, 10);
}

/** The instant a restaurant-local calendar day starts. */
export function startOfDay(day: string, timeZone: string): Date {
  const guess = new Date(`${day}T00:00:00.000Z`);
  const first = new Date(guess.getTime() - offsetMs(guess, timeZone));
  return new Date(guess.getTime() - offsetMs(first, timeZone));
}

export function addDays(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

export function weekdayOf(day: string): number {
  return new Date(`${day}T00:00:00Z`).getUTCDay();
}

/** Minutes since local midnight. */
export function minutesOfDay(at: Date, timeZone: string): number {
  const local = new Date(at.getTime() + offsetMs(at, timeZone));
  return local.getUTCHours() * 60 + local.getUTCMinutes();
}

/** Is `now` (minutes since midnight) inside HH:mm to HH:mm? A window may run past midnight. */
export function withinHours(
  now: number,
  from: string | null,
  to: string | null,
): boolean {
  if (!from || !to) return true;
  const minutes = (time: string) =>
    Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
  const [start, end] = [minutes(from), minutes(to)];
  return start <= end ? now >= start && now < end : now >= start || now < end;
}

export interface DayRange {
  from: string;
  to: string;
  days: number;
  start: Date;
  /** Exclusive. */
  end: Date;
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Inclusive local-day range; defaults to the last `fallbackDays` days, capped at 366. */
export function dayRange(
  timeZone: string,
  from?: string,
  to?: string,
  fallbackDays = 30,
): DayRange {
  const today = dayKey(new Date(), timeZone);
  let last = to && DAY_RE.test(to) ? to : today;
  let first =
    from && DAY_RE.test(from) ? from : addDays(last, -(fallbackDays - 1));
  if (first > last) [first, last] = [last, first];
  let days = Math.round((Date.parse(last) - Date.parse(first)) / DAY_MS) + 1;
  if (days > 366) {
    days = 366;
    first = addDays(last, -365);
  }
  return {
    from: first,
    to: last,
    days,
    start: startOfDay(first, timeZone),
    end: startOfDay(addDays(last, 1), timeZone),
  };
}

export function previousRange(range: DayRange, timeZone: string): DayRange {
  return dayRange(
    timeZone,
    addDays(range.from, -range.days),
    addDays(range.from, -1),
  );
}
