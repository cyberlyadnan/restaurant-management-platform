import { round2 } from '../../common/money';

export const toMinutes = (time: string) =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/** Start and length in minutes. A shift that ends "before" it starts runs past midnight. */
export function span(shift: { startTime: string; endTime: string }) {
  const start = toMinutes(shift.startTime);
  const end = toMinutes(shift.endTime);
  return { start, end: end > start ? end : end + 1440 };
}

export const shiftHours = (shift: { startTime: string; endTime: string }) => {
  const { start, end } = span(shift);
  return round2((end - start) / 60);
};

export function overlaps(
  a: { startTime: string; endTime: string },
  b: { startTime: string; endTime: string },
) {
  const [x, y] = [span(a), span(b)];
  return x.start < y.end && y.start < x.end;
}
