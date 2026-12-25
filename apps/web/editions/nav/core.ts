import { BarChart3, ChefHat, LayoutDashboard, LayoutGrid, ReceiptText, Settings, ShoppingBag, UsersRound, UtensilsCrossed } from "lucide-react";
import type { NavItem, SectionTab } from "./types";

export const CORE_NAV: NavItem[] = [
  { label: "Today", href: "/dashboard", icon: LayoutDashboard, group: "Service", order: 0, hint: "Live sales, tables and kitchen", keywords: "dashboard home overview" },
  { label: "Billing", href: "/pos", icon: ShoppingBag, group: "Service", order: 1, permission: "orders.create", hint: "Take an order or settle a bill", keywords: "pos point of sale register new order checkout" },
  { label: "Tables", href: "/tables", icon: LayoutGrid, group: "Service", order: 2, permission: "tables.manage", hint: "Floor plan, move, merge and bill", keywords: "floor seats" },
  { label: "Orders", href: "/orders", icon: ReceiptText, group: "Service", order: 3, permission: "sales.view", hint: "Past bills, reprints and refunds", keywords: "history bills refund reprint invoice" },
  { label: "Kitchen screen", href: "/kds", icon: ChefHat, group: "Kitchen & stock", order: 0, permission: "kds.manage", hint: "Tickets by station with timers", keywords: "kds display kot" },
  { label: "Menu", href: "/menu", icon: UtensilsCrossed, group: "Kitchen & stock", order: 1, permission: "menu.manage", hint: "Dishes, prices and add-ons", keywords: "items categories modifiers combo" },
  { label: "Reports", href: "/reports", icon: BarChart3, group: "Numbers", order: 0, permission: "reports.access", feature: "reports", hint: "Sales, GST, dishes and staff", keywords: "gst tax export csv sales" },
  { label: "Staff", href: "/settings/staff", icon: UsersRound, group: "Back office", order: 3, permission: "users.manage", hint: "Accounts and PINs", keywords: "users roles waiter" },
  { label: "Settings", href: "/settings", icon: Settings, group: "Back office", order: 9, permission: "settings.manage", hint: "Outlet details and preferences", keywords: "gst number upi branch" },
];

export const CORE_SETTINGS: SectionTab[] = [
  { label: "Outlet", href: "/settings" },
  { label: "Staff", href: "/settings/staff", permission: "users.manage" },
];
