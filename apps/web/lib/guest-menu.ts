import type { UiTheme } from "@nodedr-restaurant/types";
import type { MenuItem } from "@/hooks/use-menu";

export interface GuestDish extends Pick<MenuItem, "id" | "name" | "modifierGroups"> {
  description: string | null;
  imageUrl: string | null;
  price: string;
  isVeg: boolean;
  isVegan: boolean;
  spiceLevel: string;
  allergens: string[];
  calories: number | null;
}

export interface GuestActiveOffer {
  id: string;
  code: string;
  name: string;
  type: "PERCENT" | "FLAT";
  value: number;
  minOrder: number;
  maxDiscount: number | null;
}

export interface GuestMenu {
  /** The restaurant's own colours. */
  theme?: UiTheme;
  /** Dish ids, most ordered first, from the last 30 days of bills. */
  popularIds?: string[];
  orderingEnabled: boolean;
  feedbackEnabled?: boolean;
  restaurantName: string;
  logoUrl: string | null;
  currency?: string;
  branchName: string;
  branchAddress?: string | null;
  branchPhone?: string | null;
  googleReviewUrl?: string | null;
  upiEnabled?: boolean;
  tableName: string;
  tableSessionToken: string;
  activeOffers?: GuestActiveOffer[];
  categories: { id: string; name: string; items: GuestDish[] }[];
}

export interface CheckedInGuest {
  guestSessionToken: string;
  customer: {
    id: string;
    name: string;
    phone: string;
    birthday: string | null;
    loyaltyPoints: number;
    marketingOptIn: boolean;
  };
}

export type TablePipelineStage =
  | "IDLE"
  | "PLACED"
  | "ACCEPTED"
  | "PREPARING"
  | "READY"
  | "SERVED"
  | "BILLED"
  | "PAID";

export interface TableStatus {
  total: number;
  orderNumbers: string[];
  summary?: {
    subtotal: number;
    discount: number;
    tax: number;
    total: number;
    paid: number;
    due: number;
    stage: TablePipelineStage;
  };
  orders?: {
    id: string;
    orderNumber: string;
    status: string;
    publicToken: string | null;
    total: number;
    paid: number;
    due: number;
    createdAt: string;
  }[];
  items: {
    id?: string;
    name: string;
    quantity: number;
    lineTotal: number;
    kitchenNote?: string | null;
    orderNumber?: string;
    status: string;
  }[];
  upiLink?: string | null;
  upiVpa?: string | null;
  currency?: string;
  publicBillToken?: string | null;
  openRequests: string[];
  requestDetails?: { type: string; note: string | null; createdAt: string; acceptedByName?: string | null; canAskAgain?: boolean }[];
  feedbackGiven?: boolean;
  googleReviewUrl?: string | null;
}

export interface GuestCartLine {
  key: string;
  dish: GuestDish;
  quantity: number;
  modifierIds: string[];
  modifierLabel: string;
  unitPrice: number;
}

/** The sheets behind the bar at the foot of the QR menu. */
export type GuestHub = "cart" | "orders" | "call" | "bill" | "review";

export interface GuestOrderingProps {
  qrToken: string;
  menu: GuestMenu;
  cart: GuestCartLine[];
  guest: CheckedInGuest | null;
  onCartChange: (cart: GuestCartLine[]) => void;
  hub: GuestHub | null;
  onHubChange: (hub: GuestHub | null) => void;
  /** An order needs a name and a number. */
  onNeedGuest: () => void;
}
