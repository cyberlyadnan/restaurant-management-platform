"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Banknote, CheckCircle2, CreditCard, ExternalLink, ReceiptText, Smartphone } from "lucide-react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { toast } from "sonner";
import { Field } from "@/components/kit/form";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { formatCurrency } from "@/lib/format";
import type { CheckedInGuest, TableStatus } from "@/lib/guest-menu";

export function GuestPaySheet({
  qrToken,
  status,
  guest,
  onDone,
}: {
  qrToken: string;
  status: TableStatus;
  guest: CheckedInGuest | null;
  onDone?: () => void;
}) {
  const queryClient = useQueryClient();
  const [reference, setReference] = useState("");
  const due = status.summary?.due ?? status.total;
  const paymentPending = status.openRequests.includes("PAYMENT_VERIFY");
  const pendingNote = status.requestDetails?.find((r) => r.type === "PAYMENT_VERIFY")?.note;

  const notifyPayment = useMutation({
    mutationFn: (method: "UPI" | "CASH" | "CARD") =>
      api.post<{ ok: boolean; note: string }>(`/public/menu/${qrToken}/payment-intent`, {
        method,
        amount: due,
        reference: method === "UPI" && reference.trim() ? reference.trim() : undefined,
        guestSessionToken: guest?.guestSessionToken,
      }),
    onSuccess: (_res, method) => {
      toast.success(
        method === "UPI"
          ? "UPI confirmation sent to the cashier!"
          : method === "CARD"
            ? "Waiter notified to bring the card machine."
            : "Waiter notified to collect cash at your table.",
      );
      queryClient.invalidateQueries({ queryKey: ["guest-status", qrToken] });
      onDone?.();
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Could not send payment notice"),
  });

  if (due <= 0) {
    return (
      <div className="space-y-4 py-6 text-center">
        <CheckCircle2 className="mx-auto size-12 text-success" />
        <div>
          <p className="font-heading text-xl font-semibold">All settled!</p>
          <p className="mt-1 text-sm text-muted-foreground">
            There is no unpaid balance on this table.
          </p>
        </div>
        {status.publicBillToken && (
          <Link
            href={`/bill/${status.publicBillToken}`}
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            <ReceiptText className="size-4" /> View digital receipt
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5 py-2">
      <div className="rounded-2xl bg-[linear-gradient(135deg,var(--sidebar)_0%,var(--sidebar-deep)_100%)] p-5 text-center text-white">
        <p className="text-xs tracking-wider text-sidebar-foreground uppercase">Amount to pay</p>
        <p className="mt-1 font-heading text-4xl font-semibold tabular-nums">
          {formatCurrency(due)}
        </p>
        {status.orderNumbers.length > 0 && (
          <p className="mt-1 text-xs text-sidebar-foreground">
            Order #{status.orderNumbers.join(", #")} · GST included
          </p>
        )}
      </div>

      {paymentPending && (
        <div className="flex items-start gap-2.5 rounded-xl border border-success/30 bg-success/10 p-3 text-sm text-success">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
          <div>
            <p className="font-semibold">Payment notice sent to the team</p>
            {pendingNote && <p className="text-xs opacity-90">{pendingNote}</p>}
          </div>
        </div>
      )}

      {status.upiLink ? (
        <div className="space-y-4 rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-heading text-base font-semibold">Pay instantly via UPI</p>
              <p className="text-xs text-muted-foreground">
                GPay, PhonePe, Paytm or any UPI app
              </p>
            </div>
            <Smartphone className="size-5 text-primary" />
          </div>

          <a
            href={status.upiLink}
            className={buttonVariants({ size: "lg", className: "h-12 w-full text-base" })}
          >
            <ExternalLink className="size-4" /> Open UPI App ({formatCurrency(due)})
          </a>

          <div className="flex flex-col items-center gap-2 rounded-xl bg-muted/50 p-4">
            <div className="rounded-xl bg-white p-3 ring-1 ring-border">
              <QRCodeSVG value={status.upiLink} size={160} />
            </div>
            <p className="text-xs text-muted-foreground">
              Or scan this QR from another phone ({status.upiVpa})
            </p>
          </div>

          <form
            className="space-y-3 border-t border-border pt-3"
            onSubmit={(e) => {
              e.preventDefault();
              notifyPayment.mutate("UPI");
            }}
          >
            <Field
              label="UPI Reference / UTR (optional)"
              hint="Helps our cashier verify your payment instantly."
            >
              {(id) => (
                <Input
                  id={id}
                  placeholder="e.g. 432198765432"
                  maxLength={100}
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                />
              )}
            </Field>
            <Button
              type="submit"
              variant="secondary"
              size="lg"
              className="h-11 w-full font-semibold"
              disabled={notifyPayment.isPending}
            >
              <CheckCircle2 className="size-4" />
              {notifyPayment.isPending ? "Notifying cashier…" : "I've completed UPI payment"}
            </Button>
          </form>
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-muted/40 p-4 text-center text-sm text-muted-foreground">
          Online UPI ID is not configured for this outlet yet. Choose Cash or Card below and our team will come to your table.
        </div>
      )}

      <div className="space-y-2">
        <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          Or pay at your table
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="h-11"
            disabled={notifyPayment.isPending}
            onClick={() => notifyPayment.mutate("CARD")}
          >
            <CreditCard className="size-4" /> Card machine
          </Button>
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="h-11"
            disabled={notifyPayment.isPending}
            onClick={() => notifyPayment.mutate("CASH")}
          >
            <Banknote className="size-4" /> Cash at table
          </Button>
        </div>
      </div>

      {status.publicBillToken && (
        <Link
          href={`/bill/${status.publicBillToken}`}
          className={buttonVariants({ variant: "ghost", className: "w-full" })}
        >
          <ReceiptText className="size-4" /> Open printable digital bill
        </Link>
      )}
    </div>
  );
}
