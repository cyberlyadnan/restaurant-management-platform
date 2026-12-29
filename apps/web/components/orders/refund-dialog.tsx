"use client";

import type { PaymentMethodDto } from "@nodedr-restaurant/types";
import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useRefundOrder } from "@/hooks/use-orders";
import { ApiError } from "@/lib/api";
import { formatCurrency, humanize } from "@/lib/format";

const METHODS: PaymentMethodDto[] = ["CASH", "CARD", "UPI", "STORE_CREDIT"];

export function RefundDialog({
  branchId,
  orderId,
  orderNumber,
  maxAmount,
  onAccount = false,
}: {
  branchId: string | null;
  orderId: string;
  orderNumber: string;
  maxAmount: number;
  /** Part of the bill sits on a house account, so it can be taken off there. */
  onAccount?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(String(maxAmount));
  const [method, setMethod] = useState<PaymentMethodDto>(onAccount ? "HOUSE_ACCOUNT" : "CASH");
  const [reason, setReason] = useState("");
  const refund = useRefundOrder(branchId);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    refund.mutate(
      { orderId, dto: { amount: Number(amount), method, reason: reason || undefined } },
      {
        onSuccess: () => {
          toast.success(`${formatCurrency(amount)} refunded on #${orderNumber}`);
          setOpen(false);
        },
        onError: (err) => toast.error(err instanceof ApiError ? err.message : "Refund failed"),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="outline" className="flex-1">
            <RotateCcw /> Refund
          </Button>
        }
      />
      <DialogContent className="sm:max-w-sm">
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Refund order #{orderNumber}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor="refund-amount">Amount, up to {formatCurrency(maxAmount)}</Label>
            <Input
              id="refund-amount"
              type="number"
              min="0"
              max={maxAmount}
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              autoFocus
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label>Give it back by</Label>
            <Select value={method} onValueChange={(v) => setMethod(v as PaymentMethodDto)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(onAccount ? ["HOUSE_ACCOUNT" as const, ...METHODS] : METHODS).map((m) => (
                  <SelectItem key={m} value={m}>
                    {humanize(m)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="refund-reason">Reason</Label>
            <Input id="refund-reason" value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="submit" variant="destructive" disabled={refund.isPending}>
              {refund.isPending ? "Refunding…" : "Issue refund"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
