"use client";

import type { PaymentMethodDto } from "@nodedr-restaurant/types";
import { useState } from "react";
import { toast } from "sonner";
import { Field, NativeSelect, Segmented } from "@/components/kit/form";
import { Quantity } from "@/components/pos/quantity";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useRecordPartialPayment, type CreatedOrder } from "@/hooks/use-orders";
import { formatCurrency } from "@/lib/format";
import { round2 } from "@/lib/pricing-preview";

const METHODS: { value: PaymentMethodDto; label: string }[] = [
  { value: "CASH", label: "Cash" },
  { value: "UPI", label: "UPI" },
  { value: "CARD", label: "Card" },
  { value: "WALLET", label: "Wallet" },
];

/** Takes one payment after another until the bill is covered. */
export function SplitBillDialog({
  onOpenChange,
  order,
  branchId,
  due,
  onFullyPaid,
}: {
  onOpenChange: (open: boolean) => void;
  order: CreatedOrder;
  branchId: string | null;
  due: number;
  onFullyPaid: (order: CreatedOrder) => void;
}) {
  // `order` refetches after each payment; the split is measured from the bill as it was when this opened.
  const [startingDue] = useState(due);
  const [paid, setPaid] = useState<{ name: string; amount: number; method: string }[]>([]);
  const [mode, setMode] = useState<"EQUAL" | "CUSTOM">("EQUAL");
  const [people, setPeople] = useState(2);
  const [amount, setAmount] = useState("");
  const [name, setName] = useState("");
  const [method, setMethod] = useState<PaymentMethodDto>("CASH");
  const record = useRecordPartialPayment(branchId);

  const collected = round2(paid.reduce((sum, p) => sum + p.amount, 0));
  const remaining = round2(startingDue - collected);
  const left = Math.max(1, people - paid.length);
  // The last person covers the rounding.
  const share = left === 1 ? remaining : round2(remaining / left);
  const next = mode === "EQUAL" ? share : Number(amount) || 0;
  const payer = name.trim() || `Guest ${paid.length + 1}`;

  const pay = (event: React.FormEvent) => {
    event.preventDefault();
    record.mutate(
      { orderId: order.id, dto: { payment: { method, amount: next, payerName: payer } } },
      {
        onSuccess: (result) => {
          setPaid([...paid, { name: payer, amount: next, method }]);
          setName("");
          setAmount("");
          if (result.isFullyPaid) onFullyPaid(result.order);
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Payment not recorded"),
      },
    );
  };

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Split the bill</DialogTitle>
          <DialogDescription>
            {formatCurrency(remaining)} left of {formatCurrency(startingDue)}
          </DialogDescription>
        </DialogHeader>
        <div className="h-1.5 rounded-full bg-chart-track">
          <div className="h-full rounded-full bg-chart-1" style={{ width: `${(collected / startingDue) * 100}%` }} />
        </div>
        {paid.length > 0 && (
          <ul className="space-y-1 text-sm">
            {paid.map((p, i) => (
              <li key={i} className="flex justify-between">
                <span>
                  {p.name} <span className="text-muted-foreground">by {p.method.toLowerCase()}</span>
                </span>
                <span className="tabular-nums">{formatCurrency(p.amount)}</span>
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={pay} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Segmented
              label="How to split"
              value={mode}
              onChange={setMode}
              options={[
                { value: "EQUAL", label: "Equally" },
                { value: "CUSTOM", label: "By amount" },
              ]}
            />
            {mode === "EQUAL" && (
              <Quantity label="people" value={people} onChange={(delta) => setPeople(Math.min(20, Math.max(2, paid.length + 1, people + delta)))} />
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {mode === "CUSTOM" && (
              <Field label="Amount">
                {(id) => <Input id={id} type="number" step="0.01" min="0.01" max={remaining} required value={amount} onChange={(e) => setAmount(e.target.value)} />}
              </Field>
            )}
            <Field label="Name (optional)">
              {(id) => <Input id={id} value={name} maxLength={60} placeholder={`Guest ${paid.length + 1}`} onChange={(e) => setName(e.target.value)} />}
            </Field>
            <Field label="Paid by">
              {(id) => (
                <NativeSelect id={id} value={method} onChange={(e) => setMethod(e.target.value as PaymentMethodDto)}>
                  {METHODS.map((m) => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </NativeSelect>
              )}
            </Field>
          </div>
          <Button type="submit" size="lg" className="w-full" disabled={record.isPending || next <= 0 || next > remaining}>
            {record.isPending ? "Recording…" : `Take ${formatCurrency(next)} from ${payer}`}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
