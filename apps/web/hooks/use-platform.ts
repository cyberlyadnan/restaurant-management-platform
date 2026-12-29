"use client";

import type { BillingPeriod, PlanDto, PlatformDashboardStats, PlatformLoginDto, PlatformSessionUser, RestaurantStatus, SidebarStyle, SubscriptionPaymentMethod, SubscriptionStatus, ThemeColorPreset, ThemeMode, UiTheme, UpdateThemeSettingsDto } from "@nodedr-restaurant/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";

// Decimal columns arrive as strings.
type Amount = string | number;

export interface AdminSubscription {
  id: string;
  restaurantId: string;
  planId: string;
  status: SubscriptionStatus;
  billingPeriod: BillingPeriod;
  amount: Amount;
  startDate: string;
  endDate: string;
  notes: string | null;
  createdAt: string;
  plan: PlanDto;
  restaurant?: { id: string; name: string; ownerName: string | null; ownerEmail: string | null; status: RestaurantStatus };
}
export interface AdminRestaurant {
  id: string;
  name: string;
  status: RestaurantStatus;
  ownerName: string | null;
  ownerEmail: string | null;
  ownerPhone: string | null;
  branchCount: number;
  userCount: number;
  createdAt: string;
  activeSubscription: AdminSubscription | null;
}
export interface AdminPayment {
  id: string;
  amount: Amount;
  method: SubscriptionPaymentMethod;
  status: string;
  reference: string | null;
  paymentDate: string;
  restaurant?: { id: string; name: string };
  recordedBy: { name: string } | null;
}
export interface AdminInvoice {
  id: string;
  invoiceNumber: string;
  billingPeriodStart: string;
  billingPeriodEnd: string;
  subtotal: Amount;
  taxAmount: Amount;
  discountAmount: Amount;
  totalAmount: Amount;
  status: string;
  issueDate: string;
  dueDate: string | null;
  paidAt: string | null;
  restaurant?: { id: string; name: string; legalName: string | null; ownerName: string | null; ownerEmail: string | null };
  subscription?: { plan: { name: string } } | null;
}
export interface AdminRestaurantDetail {
  restaurant: Omit<AdminRestaurant, "branchCount" | "userCount" | "activeSubscription"> & {
    legalName: string | null;
    themeMode?: ThemeMode;
    themeColor?: ThemeColorPreset;
    themeCustomColor?: string | null;
    themeSidebarStyle?: SidebarStyle;
    featureGrants: string[];
    featureBlocks: string[];
    branches: { id: string; name: string; address: string | null; phone: string | null }[];
    users: { id: string; name: string; email: string | null; isActive: boolean; role: { name: string; label: string } }[];
    subscriptions: AdminSubscription[];
    subscriptionPayments: AdminPayment[];
    subscriptionInvoices: AdminInvoice[];
  };
}

/** GET /platform/<path>; every admin list and detail goes through here. */
export function usePlatformQuery<T>(path: string) {
  return useQuery({ queryKey: ["platform", path], queryFn: () => api.get<T>(`/platform/${path}`) });
}

/** An admin change: refreshes everything on screen and says what happened. */
export function usePlatformAction<V>(run: (input: V) => Promise<unknown>, done: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: () => {
      toast.success(done);
      queryClient.invalidateQueries({ queryKey: ["platform"] });
      queryClient.invalidateQueries({ queryKey: ["public", "plans"] });
    },
    onError: (error) => toast.error(error.message),
  });
}

export const usePlatformDashboard = () => usePlatformQuery<PlatformDashboardStats>("dashboard");
export const usePlatformPlans = () => usePlatformQuery<PlanDto[]>("plans");

export function usePlatformMe() {
  return useQuery({ queryKey: ["platform", "me"], queryFn: () => api.get<{ user: PlatformSessionUser }>("/platform/auth/me"), retry: false });
}

export function usePlatformLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: PlatformLoginDto) => api.post<{ user: PlatformSessionUser }>("/platform/auth/login", dto),
    onSuccess: (data) => queryClient.setQueryData(["platform", "me"], { user: data.user }),
  });
}

export function usePlatformLogout() {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: () => api.post("/platform/auth/logout"), onSuccess: () => queryClient.clear() });
}

export function usePlatformTheme() {
  return usePlatformQuery<{ theme: UiTheme }>("theme");
}

export function useUpdatePlatformTheme() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpdateThemeSettingsDto) => api.patch<{ theme: UiTheme }>("/platform/theme", dto),
    onSuccess: () => {
      toast.success("Platform theme saved");
      queryClient.invalidateQueries({ queryKey: ["platform", "theme"] });
      queryClient.invalidateQueries({ queryKey: ["public", "theme"] });
    },
    onError: (error) => toast.error(error.message),
  });
}
