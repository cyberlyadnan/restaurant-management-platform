// What the Premium plan adds inside lower-plan screens. Lower-plan copies get
// premium.stub.tsx in this file's place.
import type { ComponentProps, ComponentType } from "react";
import { DeliveryDialog as Dialog } from "@/components/delivery/delivery-dialog";

/** null where the plan has no delivery desk, so billing hides the choice. */
export const DeliveryDialog: ComponentType<ComponentProps<typeof Dialog>> | null = Dialog;
export { BillFeedback } from "@/components/feedback/bill-feedback";
