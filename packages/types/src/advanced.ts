import { z } from "zod";
import { hhmm } from "./growth";
import { cartItemSchema } from "./orders";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date");
const phone = z.string().trim().min(6, "Enter a phone number").max(20);
const text = (max: number) => z.string().trim().max(max);
const optional = (max: number) => text(max).nullish().transform((v) => v || null);
const optionalTime = z.union([hhmm, z.literal("")]).nullish().transform((v) => v || null);

/** Money that lands in the restaurant's hands, as opposed to credit or cards it issued itself. */
export const receivedMethodSchema = z.enum(["CASH", "UPI", "CARD", "BANK_TRANSFER"]);
export type ReceivedMethod = z.infer<typeof receivedMethodSchema>;

// ---- website and direct orders ----

export const SITE_THEMES = ["evergreen", "terracotta", "midnight", "saffron"] as const;
export type SiteTheme = (typeof SITE_THEMES)[number];
export const siteSchema = z.object({
  slug: z.string().trim().toLowerCase().min(3).max(40).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Small letters, numbers and single dashes only"),
  isPublished: z.boolean(),
  headline: text(90),
  about: text(900),
  heroUrl: z.union([z.string().trim().max(500).regex(/^(https?:\/\/|\/(?![/\\]))\S+$/, "Use a full image link"), z.literal("")]).nullish().transform((v) => v || null),
  theme: z.enum(SITE_THEMES),
  opensAt: optionalTime,
  closesAt: optionalTime,
  closedDays: z.array(z.number().int().min(0).max(6)).max(6, "Open on at least one day"),
  acceptsPickup: z.boolean(),
  acceptsDelivery: z.boolean(),
  acceptsBookings: z.boolean(),
  minOrder: z.coerce.number().min(0).max(100_000),
  deliveryNote: optional(200),
  prepMinutes: z.coerce.number().int().min(5).max(240),
}).refine((s) => Boolean(s.opensAt) === Boolean(s.closesAt), { message: "Set both an opening and a closing time", path: ["closesAt"] });
export type SiteDto = z.infer<typeof siteSchema>;

export const onlineOrderSchema = z.object({
  isDelivery: z.boolean(),
  contactName: text(60).min(1, "Enter your name"),
  contactPhone: phone,
  address: optional(300),
  landmark: optional(120),
  notes: optional(300),
  items: z.array(cartItemSchema.extend({ quantity: z.number().int().min(1).max(50) })).min(1, "Add at least one dish").max(50),
}).refine((o) => !o.isDelivery || (o.address?.length ?? 0) >= 5, { message: "Enter the delivery address", path: ["address"] });
export type OnlineOrderDto = z.infer<typeof onlineOrderSchema>;
export const onlineOrderDecisionSchema = z.discriminatedUnion("accept", [
  z.object({ accept: z.literal(true), readyMinutes: z.coerce.number().int().min(5).max(240) }),
  z.object({ accept: z.literal(false), reason: text(160).min(2, "Tell the guest why") }),
]);
export type OnlineOrderDecision = z.infer<typeof onlineOrderDecisionSchema>;

export const siteBookingSchema = z.object({
  customerName: text(60).min(1, "Enter your name"),
  phone,
  guestCount: z.coerce.number().int().min(1).max(50),
  day,
  time: hhmm,
  specialRequests: optional(300),
});
export type SiteBookingDto = z.infer<typeof siteBookingSchema>;

export const kioskOrderSchema = z.object({
  guestName: optional(60),
  eatIn: z.boolean(),
  items: z.array(cartItemSchema.extend({ quantity: z.number().int().min(1).max(20) })).min(1).max(30),
});
export type KioskOrderDto = z.infer<typeof kioskOrderSchema>;

// ---- house accounts ----

export const houseAccountSchema = z.object({
  name: text(80).min(2),
  contactName: optional(80),
  phone: optional(20),
  gstin: z.union([z.string().trim().toUpperCase().regex(/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/, "A GSTIN has 15 characters, such as 29ABCDE1234F1Z5"), z.literal("")]).nullish().transform((v) => v || null),
  address: optional(300),
  creditLimit: z.coerce.number().positive().nullish().transform((v) => v ?? null),
  isActive: z.boolean().default(true),
});
export type HouseAccountDto = z.infer<typeof houseAccountSchema>;
export const moneyInSchema = z.object({ amount: z.coerce.number().positive(), method: receivedMethodSchema, note: optional(200) });
export type MoneyInDto = z.infer<typeof moneyInSchema>;

// ---- banquets ----

export const EVENT_KINDS = ["Wedding", "Birthday", "Corporate", "Engagement", "Anniversary", "Outdoor catering", "Other"] as const;
export const EVENT_STATUSES = ["ENQUIRY", "QUOTED", "CONFIRMED", "COMPLETED", "LOST"] as const;
export type EventStatusDto = (typeof EVENT_STATUSES)[number];
export const eventLineSchema = z.object({
  name: text(120).min(1, "Name every line"),
  rate: z.coerce.number().min(0),
  quantity: z.coerce.number().positive().default(1),
  /** Multiplied by the number of guests. */
  perGuest: z.boolean().default(false),
});
export type EventLineDto = z.infer<typeof eventLineSchema>;
export const eventSchema = z.object({
  title: text(120).min(2),
  kind: z.enum(EVENT_KINDS),
  hostName: text(80).min(1),
  hostPhone: phone,
  hostEmail: z.union([z.string().trim().email(), z.literal("")]).nullish().transform((v) => v || null),
  eventDate: day,
  startTime: optionalTime,
  endTime: optionalTime,
  guests: z.coerce.number().int().min(1).max(20_000),
  venue: optional(120),
  lines: z.array(eventLineSchema).max(40),
  discount: z.coerce.number().min(0).default(0),
  taxPercent: z.coerce.number().min(0).max(40).default(5),
  terms: optional(1500),
  notes: optional(1000),
});
export type EventDto = z.infer<typeof eventSchema>;

/** One sum for the editor, the quotation and the server. Tax is added on top, as banquet quotes do. */
export function eventTotals(event: { guests: number; lines: EventLineDto[]; discount: number; taxPercent: number }) {
  const round = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
  const subtotal = round(event.lines.reduce((sum, l) => sum + l.rate * l.quantity * (l.perGuest ? event.guests : 1), 0));
  const taxable = Math.max(0, round(subtotal - event.discount));
  const tax = round((taxable * event.taxPercent) / 100);
  return { subtotal, tax, total: round(taxable + tax) };
}

// ---- stock counts and transfers ----

export const stockCountLinesSchema = z.object({
  lines: z.array(z.object({ ingredientId: z.string(), counted: z.coerce.number().min(0).max(1_000_000).nullable() })).max(2000),
});
export type StockCountLinesDto = z.infer<typeof stockCountLinesSchema>;

export const transferSchema = z.object({
  /** ASK: the current outlet wants goods from `otherBranchId`. SEND: it dispatches to it straight away. */
  direction: z.enum(["ASK", "SEND"]),
  otherBranchId: z.string(),
  note: optional(300),
  lines: z.array(z.object({ ingredientId: z.string(), quantity: z.coerce.number().positive() })).min(1, "Add at least one ingredient").max(200),
});
export type TransferDto = z.infer<typeof transferSchema>;
export const transferQuantitiesSchema = z.object({ lines: z.array(z.object({ id: z.string(), quantity: z.coerce.number().min(0) })).max(200) });
export type TransferQuantitiesDto = z.infer<typeof transferQuantitiesSchema>;

export const publishMenuSchema = z.object({
  menuItemIds: z.array(z.string()).min(1, "Choose at least one dish").max(1000),
  branchIds: z.array(z.string()).min(1, "Choose at least one outlet").max(100),
  /** Off keeps the price each outlet already charges. New dishes always arrive with a price. */
  prices: z.boolean(),
});
export type PublishMenuDto = z.infer<typeof publishMenuSchema>;

// ---- roster ----

export const rosterShiftSchema = z.object({
  userId: z.string(),
  day,
  startTime: hhmm,
  endTime: hhmm,
  note: optional(80),
}).refine((s) => s.startTime !== s.endTime, { message: "The shift needs a length", path: ["endTime"] });
export type RosterShiftDto = z.infer<typeof rosterShiftSchema>;
export const rosterCopySchema = z.object({ from: day, to: day });

// ---- memberships ----

export const membershipPlanSchema = z.object({
  name: text(60).min(2),
  price: z.coerce.number().min(0),
  validDays: z.coerce.number().int().min(1).max(1830),
  discountPercent: z.coerce.number().positive().max(100),
  maxDiscount: z.coerce.number().positive().nullish().transform((v) => v ?? null),
  perks: optional(200),
  isActive: z.boolean().default(true),
});
export type MembershipPlanDto = z.infer<typeof membershipPlanSchema>;
export const membershipSaleSchema = z.object({
  planId: z.string(),
  name: text(80).min(1),
  phone,
  method: receivedMethodSchema,
});
export type MembershipSaleDto = z.infer<typeof membershipSaleSchema>;

// ---- food safety ----

export const checklistItemSchema = z.object({
  id: z.string().min(1).max(40),
  label: text(140).min(2),
  kind: z.enum(["CHECK", "TEMPERATURE"]),
  min: z.coerce.number().nullish(),
  max: z.coerce.number().nullish(),
});
export type ChecklistItem = z.infer<typeof checklistItemSchema>;
export const checklistSchema = z.object({
  name: text(80).min(2),
  dueTime: optionalTime,
  items: z.array(checklistItemSchema).min(1, "Add at least one point").max(60),
  isActive: z.boolean().default(true),
});
export type ChecklistDto = z.infer<typeof checklistSchema>;
export const checklistRunSchema = z.object({
  answers: z.array(z.object({ id: z.string(), ok: z.boolean().optional(), value: z.coerce.number().nullish(), note: text(200).optional() })).max(60),
});
export type ChecklistRunDto = z.infer<typeof checklistRunSchema>;

/** A reading is fine inside its limits; a tick is fine when ticked. */
export function checklistAnswerOk(item: ChecklistItem, answer: { ok?: boolean; value?: number | null }): boolean {
  if (item.kind === "CHECK") return answer.ok === true;
  if (answer.value == null) return false;
  return (item.min == null || answer.value >= item.min) && (item.max == null || answer.value <= item.max);
}

/** What FSSAI inspectors commonly ask to see. A starting point, edited per kitchen. */
export const CHECKLIST_STARTERS: { name: string; dueTime: string; items: ChecklistItem[] }[] = [
  { name: "Fridge and freezer temperatures", dueTime: "11:00", items: [
    { id: "walkin", label: "Walk-in fridge (°C)", kind: "TEMPERATURE", min: 0, max: 5 },
    { id: "veg", label: "Vegetable fridge (°C)", kind: "TEMPERATURE", min: 0, max: 5 },
    { id: "freezer", label: "Deep freezer (°C)", kind: "TEMPERATURE", min: -30, max: -18 },
    { id: "hot", label: "Hot holding counter (°C)", kind: "TEMPERATURE", min: 63, max: 90 },
  ] },
  { name: "Opening round", dueTime: "11:30", items: [
    { id: "hands", label: "Soap, paper and hot water at every hand-wash sink", kind: "CHECK" },
    { id: "gloves", label: "Team in clean aprons, hair covered, no open cuts", kind: "CHECK" },
    { id: "boards", label: "Separate boards and knives for veg and non-veg", kind: "CHECK" },
    { id: "dates", label: "Every open container has a date label", kind: "CHECK" },
    { id: "water", label: "Drinking water filter light is green", kind: "CHECK" },
  ] },
  { name: "Closing round", dueTime: "23:30", items: [
    { id: "surfaces", label: "Work surfaces washed and sanitised", kind: "CHECK" },
    { id: "oil", label: "Frying oil checked, changed if dark", kind: "CHECK" },
    { id: "bins", label: "Bins emptied and washed", kind: "CHECK" },
    { id: "food", label: "Cooked food cooled, covered and refrigerated", kind: "CHECK" },
    { id: "gas", label: "Gas valves shut", kind: "CHECK" },
  ] },
];
