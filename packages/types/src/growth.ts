import { z } from "zod";
import { cartItemSchema, paymentMethodSchema } from "./orders";

export const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm");

export const offerSchema = z.object({
  code: z.string().trim().min(2).max(24).regex(/^[A-Za-z0-9_-]+$/, "Letters, numbers, - and _ only").transform((s) => s.toUpperCase()),
  name: z.string().trim().min(2).max(80),
  type: z.enum(["PERCENT", "FLAT"]),
  value: z.coerce.number().positive(),
  minOrder: z.coerce.number().min(0).default(0),
  maxDiscount: z.coerce.number().positive().nullish(),
  startsAt: z.string().nullish(),
  endsAt: z.string().nullish(),
  daysOfWeek: z.array(z.number().int().min(0).max(6)).default([]),
  startTime: hhmm.nullish(),
  endTime: hhmm.nullish(),
  usageLimit: z.coerce.number().int().positive().nullish(),
  isActive: z.boolean().default(true),
}).refine((o) => o.type !== "PERCENT" || o.value <= 100, { message: "A percentage cannot exceed 100", path: ["value"] })
  .refine((o) => Boolean(o.startTime) === Boolean(o.endTime), { message: "Set both a start and an end time", path: ["endTime"] });
export type OfferDto = z.infer<typeof offerSchema>;

export const EXPENSE_CATEGORIES = ["Rent", "Salaries", "Utilities", "Groceries", "Gas & fuel", "Maintenance", "Marketing", "Packaging", "Licences & fees", "Other"] as const;
export const expenseSchema = z.object({
  category: z.enum(EXPENSE_CATEGORIES),
  vendor: z.string().trim().max(120).optional(),
  amount: z.coerce.number().positive(),
  paymentMethod: paymentMethodSchema.default("CASH"),
  note: z.string().trim().max(300).optional(),
  spentAt: z.string().optional(),
});
export type ExpenseDto = z.infer<typeof expenseSchema>;

const stars = z.number().int().min(1).max(5);
export const feedbackSchema = z.object({
  rating: stars,
  food: stars.optional(),
  service: stars.optional(),
  ambience: stars.optional(),
  comment: z.string().trim().max(1000).optional(),
  guestName: z.string().trim().max(60).optional(),
  guestPhone: z.string().trim().max(20).optional(),
});
export type FeedbackDto = z.infer<typeof feedbackSchema>;

export const serviceRequestSchema = z.object({
  type: z.enum(["WAITER", "WATER", "BILL", "CLEANING", "PAYMENT_VERIFY"]),
  note: z.string().trim().max(250).optional(),
  guestSessionToken: z.string().optional(),
});

export const DELIVERY_CHANNELS = ["DIRECT", "WEBSITE", "ZOMATO", "SWIGGY", "OTHER"] as const;
export const deliverySchema = z.object({
  items: z.array(cartItemSchema).min(1, "Add at least one dish"),
  notes: z.string().trim().max(300).optional(),
  channel: z.enum(DELIVERY_CHANNELS).default("DIRECT"),
  channelRef: z.string().trim().max(60).optional(),
  contactName: z.string().trim().min(1).max(80),
  contactPhone: z.string().trim().min(6).max(20),
  address: z.string().trim().min(3).max(300),
  landmark: z.string().trim().max(120).optional(),
});
export type DeliveryDto = z.infer<typeof deliverySchema>;
export const deliveryUpdateSchema = z.object({
  riderId: z.string().nullish(),
  status: z.enum(["PENDING", "ASSIGNED", "PICKED_UP", "DELIVERED", "FAILED"]).optional(),
});

export const clockSchema = z.object({ userId: z.string(), pin: z.string().min(4).max(8) });

export const printerSchema = z.object({
  name: z.string().trim().min(1).max(60),
  connection: z.enum(["NETWORK", "USB", "AGENT"]),
  host: z.string().trim().max(120).nullish(),
  port: z.coerce.number().int().min(1).max(65535).default(9100),
  paperWidth: z.union([z.literal(80), z.literal(58)]).default(80),
  role: z.enum(["RECEIPT", "KOT", "BOTH"]).default("BOTH"),
  stationId: z.string().nullish(),
  autoPrint: z.boolean().default(true),
  openDrawer: z.boolean().default(false),
  isActive: z.boolean().default(true),
}).refine((p) => p.connection === "USB" || Boolean(p.host), { message: "Enter the printer's IP address", path: ["host"] });
export type PrinterDto = z.infer<typeof printerSchema>;

export const ticketSchema = z.object({
  subject: z.string().trim().min(3).max(140),
  priority: z.enum(["LOW", "NORMAL", "HIGH"]).default("NORMAL"),
  body: z.string().trim().min(3).max(4000),
});
export const ticketReplySchema = z.object({
  body: z.string().trim().min(1).max(4000),
  status: z.enum(["OPEN", "WAITING_ON_CUSTOMER", "RESOLVED"]).optional(),
});
export const announcementSchema = z.object({
  title: z.string().trim().min(3).max(120),
  body: z.string().trim().min(3).max(600),
  level: z.enum(["INFO", "SUCCESS", "WARNING"]).default("INFO"),
  isActive: z.boolean().default(true),
  endsAt: z.string().nullish(),
});
export const featureOverrideSchema = z.object({
  featureGrants: z.array(z.string()),
  featureBlocks: z.array(z.string()),
});
