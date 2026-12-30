import { z } from "zod";

/** Something that rings on staff phones until one person takes it. */
export type AlertKind = "call" | "ready" | "order" | "online";
export type AlertLang = "en" | "hi";

export interface StaffAlert {
  kind: AlertKind;
  /** Of the service request, the kitchen ticket or the website order. */
  id: string;
  /** The table on a call, otherwise the order: what a tap on the alert opens. */
  entityId: string;
  /** "4" or "Terrace 2". Null when the food is not for a table. */
  table: string | null;
  /** What the guest asked for, on a call. */
  ask: "WAITER" | "WATER" | "BILL" | "CLEANING" | "PAYMENT_VERIFY" | null;
  /** The short order number people call out. */
  order: string | null;
  /** Guest name, dishes or note. */
  detail: string | null;
  since: string;
}

export const alertKindSchema = z.enum(["call", "ready"]);
/** The browser makers' own push services. The server posts to this address, so nothing else is accepted. */
const PUSH_HOST = /^https:\/\/([\w-]+\.)*(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)\//;
export const pushSubscriptionSchema = z.object({
  endpoint: z.string().max(1000).regex(PUSH_HOST, "This browser's push service is not known"),
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
  lang: z.enum(["en", "hi"]).default("en"),
});
export type PushSubscriptionDto = z.infer<typeof pushSubscriptionSchema>;

const ASKS: Record<NonNullable<StaffAlert["ask"]>, Record<AlertLang, (table: string) => string>> = {
  WAITER: { en: (t) => `${t} is calling a waiter`, hi: (t) => `${t} पर वेटर को बुलाया है` },
  WATER: { en: (t) => `${t} wants water`, hi: (t) => `${t} पर पानी चाहिए` },
  BILL: { en: (t) => `${t} wants the bill`, hi: (t) => `${t} पर बिल चाहिए` },
  CLEANING: { en: (t) => `${t} needs cleaning`, hi: (t) => `${t} की सफ़ाई करनी है` },
  PAYMENT_VERIFY: { en: (t) => `${t} says they have paid, please check`, hi: (t) => `${t} ने पेमेंट बताया है, देख लीजिए` },
};

/** The same sentence on the screen, in the push message and in the voice. */
export function alertText(alert: Pick<StaffAlert, "kind" | "table" | "ask" | "order">, lang: AlertLang = "en"): string {
  const hi = lang === "hi";
  const named = alert.table && /^\d/.test(alert.table) ? `${hi ? "टेबल" : "Table"} ${alert.table}` : alert.table;
  const place = named ?? (hi ? `ऑर्डर ${alert.order ?? ""}`.trim() : `Order ${alert.order ?? ""}`.trim());
  if (alert.kind === "call") return ASKS[alert.ask ?? "WAITER"][lang](place);
  if (alert.kind === "online") return hi ? "वेबसाइट से नया ऑर्डर आया है" : "New order from the website";
  if (alert.kind === "ready") return hi ? (named ? `${named} का ऑर्डर तैयार है` : `${place} तैयार है`) : named ? `${named}'s order is ready` : `${place} is ready`;
  return hi ? (named ? `नया ऑर्डर, ${named}` : `नया ${place}`) : named ? `New order, ${named}` : `New order ${alert.order ?? ""}`.trim();
}
