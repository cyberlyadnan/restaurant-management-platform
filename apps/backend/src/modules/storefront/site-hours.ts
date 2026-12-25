import type { StorefrontSite } from '@prisma/client';
import {
  addDays,
  dayKey,
  minutesOfDay,
  weekdayOf,
  withinHours,
} from '../../common/time';

const minutes = (time: string) =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/** Is the outlet taking orders at `at`? 1am in a Friday 18:00-02:00 evening is still Friday. */
export function siteOpen(
  site: Pick<StorefrontSite, 'opensAt' | 'closesAt' | 'closedDays'>,
  at: Date,
  timeZone: string,
): boolean {
  const now = minutesOfDay(at, timeZone);
  if (!withinHours(now, site.opensAt, site.closesAt)) return false;
  let day = dayKey(at, timeZone);
  if (site.opensAt && site.closesAt) {
    const overnight = minutes(site.closesAt) <= minutes(site.opensAt);
    if (overnight && now < minutes(site.closesAt)) day = addDays(day, -1);
  }
  return !site.closedDays.includes(weekdayOf(day));
}
