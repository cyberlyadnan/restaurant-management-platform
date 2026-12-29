"use client";

import { Gift, Tag, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { CheckoutExtrasProps } from "@/components/pos/checkout-types";
import { CustomerPicker } from "@/components/pos/customer-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CheckoutMembership } from "@/editions/slots/premium";
import { withParams } from "@/hooks/use-branch-api";
import { useEntitlements } from "@/hooks/use-entitlements";
import { lookupGiftCard } from "@/hooks/use-gift-cards";
import { api } from "@/lib/api";
import { formatCurrency } from "@/lib/format";

/** Guest, points, coupon and gift card on the bill. */
export function CheckoutExtrasFields({ branchId, subtotal, payable, pointValue, value, onChange }: CheckoutExtrasProps) {
  const { has } = useEntitlements();
  const { customer, points } = value;
  const usable = customer && pointValue > 0 ? Math.min(customer.loyaltyPoints, Math.floor(payable / pointValue)) : 0;

  return (
    <div className="space-y-3">
      {has("crm") && (
        <CustomerPicker branchId={branchId} customer={customer} onSelect={(next) => onChange({ ...value, customer: next, points: 0, memberDiscount: 0 })} />
      )}
      {has("memberships") && customer && (
        <CheckoutMembership customerId={customer.id} subtotal={subtotal} value={value.memberDiscount} onChange={(memberDiscount) => onChange({ ...value, memberDiscount })} />
      )}
      {has("loyalty") && usable > 0 && (
        <label className="flex items-center gap-3 rounded-lg bg-accent px-3 py-2.5 text-sm text-accent-foreground">
          <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={points > 0} onChange={(e) => onChange({ ...value, points: e.target.checked ? usable : 0 })} />
          Use {usable} points for {formatCurrency(usable * pointValue)} off
        </label>
      )}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        {has("offers") && (
          <CodeField
            icon={Tag}
            placeholder="Offer code"
            applied={value.offer && `${value.offer.code}: ${formatCurrency(value.offer.amount)} off`}
            onClear={() => onChange({ ...value, offer: null })}
            onApply={async (code) => {
              const offer = await api.get<{ code: string; name: string; amount: number }>(withParams("/offers/check", { branchId, code, subtotal }));
              onChange({ ...value, offer });
            }}
          />
        )}
        {has("gift_cards") && (
          <CodeField
            icon={Gift}
            placeholder="Gift card"
            applied={value.giftCard && `Card has ${formatCurrency(value.giftCard.balance)}`}
            onClear={() => onChange({ ...value, giftCard: null })}
            onApply={async (code) => {
              const card = await lookupGiftCard(branchId, code);
              if (!card || !card.isActive) throw new Error("No gift card with that code");
              onChange({ ...value, giftCard: { code: card.code, balance: Number(card.balance) } });
            }}
          />
        )}
      </div>
    </div>
  );
}

function CodeField({
  icon: Icon,
  placeholder,
  applied,
  onApply,
  onClear,
}: {
  icon: React.ElementType;
  placeholder: string;
  applied: string | null;
  onApply: (code: string) => Promise<void>;
  onClear: () => void;
}) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  if (applied) {
    return (
      <p className="flex h-9 items-center gap-2 rounded-lg bg-accent pr-1 pl-3 text-sm text-accent-foreground">
        <Icon className="size-4 shrink-0" />
        <span className="min-w-0 flex-1 truncate">{applied}</span>
        <button type="button" onClick={onClear} aria-label={`Remove ${placeholder.toLowerCase()}`} className="rounded-md p-1.5 hover:bg-foreground/10">
          <X className="size-4" />
        </button>
      </p>
    );
  }
  return (
    <form
      className="flex gap-1.5"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!code.trim()) return;
        setBusy(true);
        try {
          await onApply(code.trim());
          setCode("");
        } catch (error) {
          toast.error(error instanceof Error ? error.message : "That code did not work");
        } finally {
          setBusy(false);
        }
      }}
    >
      <Input aria-label={placeholder} placeholder={placeholder} value={code} onChange={(e) => setCode(e.target.value)} />
      <Button type="submit" variant="outline" disabled={busy || !code.trim()}>
        Apply
      </Button>
    </form>
  );
}
