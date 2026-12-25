import { round2 } from '../../common/money';
import { addDays, weekdayOf } from '../../common/time';

/**
 * Expected value per coming day: the average of the same weekday in past
 * weeks, with recent weeks counting more. Simple on purpose: an owner can
 * check it by hand, and it needs only a few weeks of history.
 */
export function forecastDays(
  history: Map<string, number>,
  firstDay: string,
  today: string,
  count = 7,
) {
  return Array.from({ length: count }, (_, i) => {
    const day = addDays(today, i + 1);
    let weighted = 0;
    let weights = 0;
    let samples = 0;
    for (let week = 1; week <= 8; week++) {
      const past = addDays(day, -7 * week);
      if (past >= today) continue; // today is not finished yet
      if (past < firstDay) break;
      const weight = 0.8 ** (week - 1);
      weighted += (history.get(past) ?? 0) * weight;
      weights += weight;
      samples++;
    }
    return {
      day,
      weekday: weekdayOf(day),
      samples,
      expected: weights ? round2(weighted / weights) : 0,
    };
  });
}
