"use client";

import { CreditCard } from "lucide-react";
import { useBranchQuery } from "@/hooks/use-branch-api";
import { formatCurrency } from "@/lib/format";

/** Offers a member's discount at checkout. */
export function CheckoutMembership({ customerId, subtotal, value, onChange }: { customerId: string; subtotal: number; value: number; onChange: (discount: number) => void }) {
  const { data } = useBranchQuery<{ membership: { plan: string; endsAt: string; discount: number } | null }>("memberships", `/memberships/customers/${customerId}`, { params: { subtotal } });
  const membership = data?.membership;
  if (!membership) return null;
  return (
    <label className="flex items-center gap-3 rounded-lg bg-marigold-100 px-3 py-2.5 text-sm font-medium text-marigold-700 dark:bg-marigold-400/15 dark:text-marigold-300">
      <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={value > 0} onChange={(e) => onChange(e.target.checked ? membership.discount : 0)} />
      <CreditCard className="size-4 shrink-0" />
      <span className="flex-1">{membership.plan} member, {formatCurrency(membership.discount)} off</span>
    </label>
  );
}
