"use client";

import { NativeSelect } from "@/components/kit/form";
import { useBranchQuery } from "@/hooks/use-branch-api";
import { formatCurrency } from "@/lib/format";

/** Account picker shown at checkout once "Account" is chosen. */
export function PayOnAccount({ due, value, onChange }: { due: number; value: string; onChange: (accountId: string) => void }) {
  const { data } = useBranchQuery<{ id: string; name: string; balance: number; available: number | null }[]>("house-accounts", "/house-accounts/choices");
  const chosen = data?.find((a) => a.id === value);
  if (data?.length === 0) return <p className="mt-3 rounded-xl bg-muted p-3 text-sm text-muted-foreground">Open an account under House accounts first.</p>;
  const over = chosen?.available != null && chosen.available < due;
  return (
    <div className="mt-3 rounded-xl bg-muted p-3 text-sm">
      <NativeSelect aria-label="House account" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Choose the account</option>
        {data?.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
      </NativeSelect>
      {chosen && (
        <p className={over ? "mt-2 text-destructive" : "mt-2 text-muted-foreground"}>
          Owes {formatCurrency(chosen.balance)}. {chosen.available == null ? "No limit." : over ? `Only ${formatCurrency(chosen.available)} is left of the limit.` : `${formatCurrency(chosen.available)} is left of the limit.`}
        </p>
      )}
    </div>
  );
}
