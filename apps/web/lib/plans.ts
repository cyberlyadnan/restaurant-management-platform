import type { BillingPeriod } from "@nodedr-restaurant/types";

interface Priced {
  monthlyPrice: number;
  quarterlyPrice?: number | null;
  halfYearlyPrice?: number | null;
  yearlyPrice: number;
}
export const PERIODS = [
  { value: "MONTHLY", label: "Monthly", months: 1, per: "a month" },
  { value: "QUARTERLY", label: "3 months", months: 3, per: "for 3 months" },
  { value: "HALF_YEARLY", label: "6 months", months: 6, per: "for 6 months" },
  { value: "YEARLY", label: "Yearly", months: 12, per: "a year" },
] as const satisfies readonly { value: BillingPeriod; label: string; months: number; per: string }[];
export type PlanPeriod = (typeof PERIODS)[number]["value"];

export function planPrice(plan: Priced, period: PlanPeriod): number {
  const price = { MONTHLY: plan.monthlyPrice, QUARTERLY: plan.quarterlyPrice, HALF_YEARLY: plan.halfYearlyPrice, YEARLY: plan.yearlyPrice }[period];
  const months = PERIODS.find((p) => p.value === period)!.months;
  return price ?? plan.monthlyPrice * months;
}

/** Whole percent saved against paying monthly. */
export function planSaving(plan: Priced, period: PlanPeriod): number {
  const months = PERIODS.find((p) => p.value === period)!.months;
  const full = plan.monthlyPrice * months;
  return full > 0 ? Math.round((1 - planPrice(plan, period) / full) * 100) : 0;
}

/** The admin API sends decimals as text. */
export function numeric<T extends Priced>(plan: T): T {
  const n = (v: number | null | undefined) => (v == null ? null : Number(v));
  return { ...plan, monthlyPrice: Number(plan.monthlyPrice), quarterlyPrice: n(plan.quarterlyPrice), halfYearlyPrice: n(plan.halfYearlyPrice), yearlyPrice: Number(plan.yearlyPrice) };
}
