import { round2 } from '../../common/money';

const DAY_MS = 86_400_000;

/**
 * Splits what is owed by how long it has been owed. Payments settle the oldest
 * bills first, so whatever is still open sits on the newest charges.
 */
export function ageing(
  balance: number,
  charges: { amount: number; createdAt: Date }[],
  now: Date,
) {
  const buckets = { days30: 0, days60: 0, older: 0 };
  let open = balance;
  const newestFirst = [...charges].sort(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
  );
  for (const charge of newestFirst) {
    if (open <= 0) break;
    const part = Math.min(open, charge.amount);
    const age = (now.getTime() - charge.createdAt.getTime()) / DAY_MS;
    const bucket = age <= 30 ? 'days30' : age <= 60 ? 'days60' : 'older';
    buckets[bucket] = round2(buckets[bucket] + part);
    open = round2(open - part);
  }
  return buckets;
}
