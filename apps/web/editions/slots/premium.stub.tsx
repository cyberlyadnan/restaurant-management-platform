import type { CartItemDto, SessionUser } from "@nodedr-restaurant/types";

export const DeliveryDialog = null as React.ComponentType<{
  items: CartItemDto[];
  onOpenChange: (open: boolean) => void;
  onPlaced: () => void;
}> | null;

export const BillFeedback = (_props: { token: string; given: boolean; googleReviewUrl: string | null }) => null;

export const HeaderOrders = (_props: { user?: SessionUser }) => null;
export const PayOnAccount = null as React.ComponentType<{ due: number; value: string; onChange: (accountId: string) => void }> | null;
export const CheckoutMembership = (_props: { customerId: string; subtotal: number; value: number; onChange: (discount: number) => void }) => null;
