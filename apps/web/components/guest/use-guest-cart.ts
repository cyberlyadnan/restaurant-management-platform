import { useState } from "react";
import type { GuestCartLine, GuestDish } from "@/lib/guest-menu";

/** The basket behind the table QR menu, the website and the kiosk. */
export function useGuestCart() {
  const [cart, setCart] = useState<GuestCartLine[]>([]);
  const change = (key: string, delta: number) =>
    setCart((was) => was.map((l) => (l.key === key ? { ...l, quantity: l.quantity + delta } : l)).filter((l) => l.quantity > 0));
  const add = (dish: GuestDish, modifierIds: string[] = [], modifierLabel = "", quantity = 1) => {
    const key = [dish.id, ...[...modifierIds].sort()].join("|");
    const extra = dish.modifierGroups
      .flatMap((g) => g.modifierGroup.modifiers)
      .filter((m) => modifierIds.includes(m.id))
      .reduce((sum, m) => sum + Number(m.priceAdjustment), 0);
    setCart((was) =>
      was.some((l) => l.key === key)
        ? was.map((l) => (l.key === key ? { ...l, quantity: l.quantity + quantity } : l))
        : [...was, { key, dish, quantity, modifierIds, modifierLabel, unitPrice: Number(dish.price) + extra }],
    );
  };
  return {
    cart,
    setCart,
    add,
    change,
    remove: (dish: GuestDish) => {
      const line = cart.findLast((l) => l.dish.id === dish.id);
      if (line) change(line.key, -1);
    },
    quantityOf: (dish: GuestDish) => cart.filter((l) => l.dish.id === dish.id).reduce((sum, l) => sum + l.quantity, 0),
    count: cart.reduce((sum, l) => sum + l.quantity, 0),
    total: cart.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0),
    items: cart.map((l) => ({ menuItemId: l.dish.id, quantity: l.quantity, modifierIds: l.modifierIds })),
  };
}
export type GuestCart = ReturnType<typeof useGuestCart>;
