import { Bike, Clock, Lightbulb, MessageSquareHeart, Send } from "lucide-react";
import type { NavItem } from "./types";

export const PREMIUM_NAV: NavItem[] = [
  { label: "Delivery", href: "/delivery", icon: Bike, group: "Service", order: 4, permission: "delivery.manage", feature: "delivery", hint: "Dispatch board and riders", keywords: "rider zomato swiggy dispatch" },
  { label: "Win back", href: "/engagement", icon: Send, group: "Guests", order: 1, permission: "customers.manage", feature: "engagement", hint: "Guests to message this week", keywords: "marketing whatsapp birthday segment campaign" },
  { label: "Feedback", href: "/feedback", icon: MessageSquareHeart, group: "Guests", order: 3, permission: "feedback.view", feature: "feedback", hint: "Ratings from the digital bill", keywords: "review rating stars" },
  { label: "Insights", href: "/insights", icon: Lightbulb, group: "Numbers", order: 1, permission: "insights.view", feature: "analytics", hint: "Menu profit, forecast and Leak Guard", keywords: "analytics forecast leak guard menu engineering heatmap" },
  { label: "Attendance", href: "/attendance", icon: Clock, group: "Back office", order: 2, permission: "attendance.manage", feature: "attendance", hint: "PIN clock-in and labour cost", keywords: "clock hours shift labour" },
];
