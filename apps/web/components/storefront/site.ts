import type { GuestMenu } from "@/lib/guest-menu";

export interface Site {
  slug: string;
  restaurantName: string;
  logoUrl: string | null;
  branchName: string;
  address: string | null;
  phone: string | null;
  headline: string;
  about: string;
  heroUrl: string | null;
  theme: string;
  opensAt: string | null;
  closesAt: string | null;
  closedDays: number[];
  acceptsPickup: boolean;
  acceptsDelivery: boolean;
  acceptsBookings: boolean;
  minOrder: number;
  deliveryNote: string | null;
  prepMinutes: number;
  openNow: boolean;
  today: string;
  categories: GuestMenu["categories"];
}

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** "6:30 pm" from 18:30. */
export function clock(time: string): string {
  const [h, m] = time.split(":").map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "am" : "pm"}`;
}

export function hoursText(site: Pick<Site, "opensAt" | "closesAt" | "closedDays">): string {
  const hours = site.opensAt && site.closesAt ? `${clock(site.opensAt)} to ${clock(site.closesAt)}` : "Open all day";
  return site.closedDays.length ? `${hours}, closed ${site.closedDays.map((d) => WEEKDAYS[d]).join(" and ")}` : hours;
}

/** The guest's latest order from this site, so they can find it again. */
export const lastOrderKey = (slug: string) => `restropulse_order_${slug}`;
