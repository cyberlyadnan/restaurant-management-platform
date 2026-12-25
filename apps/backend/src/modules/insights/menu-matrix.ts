import { round2 } from '../../common/money';

export type MenuClass = 'STAR' | 'WORKHORSE' | 'PUZZLE' | 'LOW' | 'NO_COST';

export interface MatrixItem {
  id: string;
  name: string;
  category: string;
  quantity: number;
  revenue: number;
  costPrice: number | null;
  taxRatePercent: number;
}

// Kasavana-Smith menu engineering: a dish is popular when it sells at least
// 70% of an even share, and profitable when its margin beats the average
// margin per plate sold. Dishes without a cost are listed but never graded.
export function classifyMenu(items: MatrixItem[]) {
  const rows = items.map((i) => {
    const unitNet =
      i.quantity > 0
        ? i.revenue / i.quantity / (1 + i.taxRatePercent / 100)
        : 0;
    return {
      ...i,
      margin: i.costPrice === null ? null : round2(unitNet - i.costPrice),
    };
  });
  const costed = rows.filter(
    (r): r is typeof r & { margin: number } => r.margin !== null,
  );
  const sold = costed.reduce((s, r) => s + r.quantity, 0);
  const popularity = costed.length ? (sold / costed.length) * 0.7 : 0;
  const margin = sold
    ? costed.reduce((s, r) => s + r.margin * r.quantity, 0) / sold
    : 0;
  const grade = (r: (typeof rows)[number]): MenuClass => {
    if (r.margin === null) return 'NO_COST';
    if (r.margin >= margin) return r.quantity >= popularity ? 'STAR' : 'PUZZLE';
    return r.quantity >= popularity ? 'WORKHORSE' : 'LOW';
  };
  return {
    popularityLine: round2(popularity),
    marginLine: round2(margin),
    items: rows.map((r) => ({
      ...r,
      class: grade(r),
      profit: r.margin === null ? null : round2(r.margin * r.quantity),
    })),
  };
}
