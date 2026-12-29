import { DietaryBadge } from "@/components/pos/dietary-badge";
import { Quantity } from "@/components/pos/quantity";
import { money } from "@/lib/format";
import type { GuestCart } from "./use-guest-cart";

export function CartLines({ cart }: { cart: Pick<GuestCart, "cart" | "change"> }) {
  return (
    <ul className="divide-y">
      {cart.cart.map((line) => (
        <li key={line.key} className="flex items-center gap-3 py-3">
          <DietaryBadge isVeg={line.dish.isVeg} size="sm" className="mt-1 self-start" />
          <div className="min-w-0 flex-1">
            <p className="leading-snug font-medium">{line.dish.name}</p>
            {line.modifierLabel && <p className="text-xs text-muted-foreground">{line.modifierLabel}</p>}
            <p className="mt-0.5 text-sm text-muted-foreground tabular-nums">{money(line.unitPrice * line.quantity)}</p>
          </div>
          <Quantity label={line.dish.name} value={line.quantity} onChange={(delta) => cart.change(line.key, delta)} />
        </li>
      ))}
    </ul>
  );
}
