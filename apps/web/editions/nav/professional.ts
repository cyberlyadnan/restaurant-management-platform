import { CalendarClock, HeartHandshake, Package, Printer, QrCode, Tag, Wallet } from "lucide-react";
import type { NavItem, SectionTab } from "./types";

export const PROFESSIONAL_NAV: NavItem[] = [
  { label: "Reservations", href: "/reservations", icon: CalendarClock, group: "Service", order: 5, permission: "reservations.manage", feature: "reservations", hint: "Bookings and arrivals", keywords: "booking" },
  { label: "Guests", href: "/customers", icon: HeartHandshake, group: "Guests", order: 0, permission: "customers.manage", feature: "crm", hint: "Visits, points and preferences", keywords: "customers crm loyalty" },
  { label: "Offers", href: "/offers", icon: Tag, group: "Guests", order: 2, permission: "offers.manage", feature: "offers", hint: "Coupon codes and happy hours", keywords: "coupon discount happy hour promo" },
  { label: "QR studio", href: "/qr-studio", icon: QrCode, group: "Guests", order: 4, permission: "tables.manage", feature: "qr_studio", hint: "Table QR cards and pamphlets", keywords: "qr pamphlet flyer print table tent" },
  { label: "Stock", href: "/inventory", icon: Package, group: "Kitchen & stock", order: 2, permission: "inventory.manage", feature: "inventory", hint: "Ingredients, recipes and waste", keywords: "inventory ingredients waste supplier purchase" },
  { label: "Expenses & profit", href: "/expenses", icon: Wallet, group: "Numbers", order: 3, permission: "expenses.manage", feature: "expenses", hint: "What you spent and what is left", keywords: "profit loss p&l rent salary" },
  { label: "Printers", href: "/printers", icon: Printer, group: "Back office", order: 4, permission: "printers.manage", feature: "printing", hint: "Bill and kitchen printers", keywords: "thermal kot escpos cash drawer" },
];

export const PROFESSIONAL_STOCK: SectionTab[] = [
  { label: "Ingredients", href: "/inventory" },
  { label: "Suppliers", href: "/inventory/suppliers" },
  { label: "Purchase orders", href: "/inventory/purchase-orders" },
  { label: "Waste", href: "/inventory/waste" },
];
