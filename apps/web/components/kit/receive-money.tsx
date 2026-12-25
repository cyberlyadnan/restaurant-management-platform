"use client";

import type { ReceivedMethod } from "@nodedr-restaurant/types";
import { useState } from "react";
import { Field, Segmented } from "@/components/kit/form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useBranchMutation } from "@/hooks/use-branch-api";
import { formatCurrency } from "@/lib/format";

export const RECEIVED: { value: ReceivedMethod; label: string }[] = [
  { value: "CASH", label: "Cash" },
  { value: "UPI", label: "UPI" },
  { value: "CARD", label: "Card" },
  { value: "BANK_TRANSFER", label: "Bank" },
];

/** Money that arrives without a restaurant bill: an advance, or an account being settled. */
export function ReceiveMoney({ title, description, due, path, invalidates, onClose }: { title: string; description: string; due: number; path: string; invalidates: string[]; onClose: () => void }) {
  const [amount, setAmount] = useState(due > 0 ? String(due) : "");
  const [method, setMethod] = useState<ReceivedMethod>("UPI");
  const [note, setNote] = useState("");
  const save = useBranchMutation<void>(() => ({ method: "post", path, body: { amount: Number(amount), method, note } }), { invalidates: [...invalidates, "shifts"], success: `${formatCurrency(amount || 0)} received` });
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="sm:max-w-sm">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate(undefined, { onSuccess: onClose });
          }}
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <Field label="Amount">{(id) => <Input id={id} type="number" inputMode="decimal" min="0.01" step="0.01" required autoFocus className="h-12 text-xl font-semibold" value={amount} onChange={(e) => setAmount(e.target.value)} />}</Field>
          <Segmented label="Received by" className="grid w-full grid-cols-4" value={method} onChange={setMethod} options={RECEIVED} />
          {method === "CASH" && <p className="text-xs text-muted-foreground">Goes into the open till shift as cash paid in.</p>}
          <Field label="Note (optional)">{(id) => <Input id={id} maxLength={200} placeholder="Cheque or reference number" value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
          <Button type="submit" size="lg" className="w-full" disabled={save.isPending}>{save.isPending ? "Saving…" : "Record payment"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
