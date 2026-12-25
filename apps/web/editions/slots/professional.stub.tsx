/* eslint-disable @typescript-eslint/no-unused-vars */
import type { SessionUser } from "@nodedr-restaurant/types";
import type { BillActionsProps, CheckoutExtrasProps } from "@/components/pos/checkout-types";
import type { RestaurantTable } from "@/hooks/use-tables";

export const TablesAside = (_props: { branchId: string | null; availableTables: RestaurantTable[] }) => null;
export const HeaderCalls = (_props: { user?: SessionUser }) => null;
export const CheckoutExtrasFields = (_props: CheckoutExtrasProps) => null;
export const BillActions = (_props: BillActionsProps) => null;
