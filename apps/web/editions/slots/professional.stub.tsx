/* eslint-disable @typescript-eslint/no-unused-vars */
import type { SessionUser } from "@nodedr-restaurant/types";
import type { BillActionsProps, CheckoutExtrasProps } from "@/components/pos/checkout-types";
import type { GuestOrderingProps } from "@/lib/guest-menu";
import type { RestaurantTable } from "@/hooks/use-tables";

export const TablesAside = (_props: { branchId: string | null; availableTables: RestaurantTable[] }) => null;
export const HeaderCalls = (_props: { user?: SessionUser }) => null;
export const CheckoutExtrasFields = (_props: CheckoutExtrasProps) => null;
export const BillActions = (_props: BillActionsProps) => null;
export const GuestOrdering = (_props: GuestOrderingProps) => null;
export const RecipeDialog = (_props: { branchId: string | null; item: { id: string; name: string; price: string }; onClose: () => void }) => null;
