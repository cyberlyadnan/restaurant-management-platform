import { Bike, BookUser, CakeSlice, Clock, CreditCard, Globe, Lightbulb, MessageSquareHeart, Send } from "lucide-react";
import type { NavItem, SectionTab } from "./types";

export const PREMIUM_NAV: NavItem[] = [
  { label: "Online orders", href: "/online", icon: Globe, group: "Service", order: 5, permission: "orders.create", feature: "storefront", hint: "Your own website, direct orders and kiosk", keywords: "website storefront kiosk tablet direct pickup" },
  { label: "Delivery", href: "/delivery", icon: Bike, group: "Service", order: 6, permission: "delivery.manage", feature: "delivery", hint: "Dispatch board and riders", keywords: "rider zomato swiggy dispatch" },
  { label: "Memberships", href: "/memberships", icon: CreditCard, group: "Guests", order: 1, permission: "customers.manage", feature: "memberships", hint: "Paid cards with a discount on every bill", keywords: "gold card subscription club" },
  { label: "Win back", href: "/engagement", icon: Send, group: "Guests", order: 2, permission: "customers.manage", feature: "engagement", hint: "Guests to message this week", keywords: "marketing whatsapp birthday segment campaign" },
  { label: "Feedback", href: "/feedback", icon: MessageSquareHeart, group: "Guests", order: 4, permission: "feedback.view", feature: "feedback", hint: "Ratings from the digital bill", keywords: "review rating stars" },
  { label: "Banquets", href: "/events", icon: CakeSlice, group: "Guests", order: 5, permission: "events.manage", feature: "events", hint: "Party and catering quotes, advances", keywords: "events catering wedding quotation hall party" },
  { label: "Insights", href: "/insights", icon: Lightbulb, group: "Numbers", order: 1, permission: "insights.view", feature: "analytics", hint: "Menu profit, forecast and Leak Guard", keywords: "analytics forecast leak guard menu engineering heatmap" },
  { label: "House accounts", href: "/house-accounts", icon: BookUser, group: "Numbers", order: 4, permission: "accounts.manage", feature: "house_accounts", hint: "Who owes you, and since when", keywords: "khata udhaar credit company statement due" },
  { label: "Attendance", href: "/attendance", icon: Clock, group: "Back office", order: 1, permission: "attendance.manage", feature: "attendance", hint: "PIN clock-in and labour cost", keywords: "clock hours shift labour" },
];

export const PREMIUM_STOCK: SectionTab[] = [];
