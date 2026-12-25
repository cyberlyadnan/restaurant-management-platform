import type { CartItemDto } from "@nodedr-restaurant/types";

export const DeliveryDialog = null as React.ComponentType<{
  items: CartItemDto[];
  onOpenChange: (open: boolean) => void;
  onPlaced: () => void;
}> | null;
