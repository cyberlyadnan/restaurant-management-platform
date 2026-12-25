import type { OrderCustomer } from "@/hooks/use-orders";

/** What the plan-dependent part of checkout feeds back into the bill. */
export interface CheckoutExtras {
  customer: OrderCustomer | null;
  points: number;
  offer: { code: string; name: string; amount: number } | null;
  giftCard: { code: string; balance: number } | null;
  /** Taken off by the guest's paid membership; 0 when it is not used. */
  memberDiscount: number;
}
export const NO_EXTRAS: CheckoutExtras = { customer: null, points: 0, offer: null, giftCard: null, memberDiscount: 0 };

export interface CheckoutExtrasProps {
  branchId: string | null;
  subtotal: number;
  /** What points can still be used against. */
  payable: number;
  pointValue: number;
  value: CheckoutExtras;
  onChange: (value: CheckoutExtras) => void;
}

export interface BillActionsProps {
  branchId: string;
  orderId: string;
  orderNumber: string;
  total: number;
}
