"use client";

import { useBranchQuery } from "./use-branch-api";

interface PeriodTotals {
  sales: number | null;
  orders: number;
  averageTicket: number | null;
  guests: number;
}

export interface DashboardOverview {
  asOf: string;
  today: PeriodTotals;
  /** Up to the same time of day, so a half-finished day is compared fairly. */
  yesterday: PeriodTotals;
  lastWeek: PeriodTotals;
  discounts: number | null;
  hours: { hour: number; orders: number; ordersYesterday: number; sales: number | null; salesYesterday: number | null }[];
  trend: { day: string; orders: number; revenue: number | null }[];
  types: { type: string; orders: number; sales: number | null }[];
  payments: { method: string; amount: number }[];
  topItems: { id: string; name: string; category: string; quantity: number; sales: number | null }[];
  prep: { minutes: number | null; tickets: number };
  tables: Record<string, number>;
  kitchen: Record<string, number>;
  open: { orders: number; value: number | null };
  alerts: { late: number; longOpen: number; lowStock: number; noShift: boolean };
  recentOrders: {
    id: string;
    orderNumber: string;
    type: string;
    status: string;
    createdAt: string;
    table: { number: string; name: string | null } | null;
    items: number;
    total: number | null;
  }[];
}

export function useDashboard() {
  return useBranchQuery<DashboardOverview>("dashboard", "/dashboard/overview", { refetchInterval: 20_000 });
}
