// What the Premium plan adds inside lower-plan screens. Lower-plan copies get
// premium.stub.tsx in this file's place.
import type { ComponentProps, ComponentType } from "react";
import { DeliveryDialog as Dialog } from "@/components/delivery/delivery-dialog";
import { PayOnAccount as AccountPicker } from "@/components/house-accounts/pay-on-account";

/** null where the plan has no delivery desk, so billing hides the choice. */
export const DeliveryDialog: ComponentType<ComponentProps<typeof Dialog>> | null = Dialog;
/** null where the plan has no house accounts, so checkout hides the method. */
export const PayOnAccount: ComponentType<ComponentProps<typeof AccountPicker>> | null = AccountPicker;
export { CheckoutMembership } from "@/components/memberships/checkout-membership";
export { BillFeedback } from "@/components/feedback/bill-feedback";
export { HeaderOrders } from "@/components/storefront/header-orders";
