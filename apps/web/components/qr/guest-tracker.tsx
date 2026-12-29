"use client";

import { Check, ChefHat, Clock, CreditCard, ReceiptText, Utensils, Wallet } from "lucide-react";
import Link from "next/link";
import { Pill, type Tone } from "@/components/kit/page";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatCurrency } from "@/lib/format";
import type { TablePipelineStage, TableStatus } from "@/lib/guest-menu";
import { cn } from "@/lib/utils";

const STEPS: { key: TablePipelineStage; label: string }[] = [
  { key: "PLACED", label: "Sent" },
  { key: "ACCEPTED", label: "Accepted" },
  { key: "PREPARING", label: "Cooking" },
  { key: "READY", label: "Ready" },
  { key: "SERVED", label: "Served" },
];

const STAGE_ORDER: Record<TablePipelineStage, number> = {
  IDLE: -1,
  PLACED: 0,
  ACCEPTED: 1,
  PREPARING: 2,
  READY: 3,
  SERVED: 4,
  BILLED: 4,
  PAID: 5,
};

const STAGE_MESSAGE: Record<TablePipelineStage, { title: string; subtitle: string }> = {
  IDLE: { title: "No orders yet", subtitle: "Browse the menu to place your first order." },
  PLACED: { title: "Order sent to kitchen", subtitle: "Waiting for the kitchen to accept your order." },
  ACCEPTED: { title: "Kitchen accepted your order", subtitle: "Your dishes are queued for preparation." },
  PREPARING: { title: "Freshly cooking right now", subtitle: "Our chefs are preparing your meal." },
  READY: { title: "Order ready!", subtitle: "Your dishes are on their way to your table." },
  SERVED: { title: "Enjoy your meal!", subtitle: "All items served. Order more anytime or pay when ready." },
  BILLED: { title: "Bill ready", subtitle: "Complete payment from your phone or at the table." },
  PAID: { title: "Payment complete", subtitle: "Thank you for dining with us!" },
};

const ITEM_STAGE: Record<string, { label: string; tone: Tone }> = {
  NEW: { label: "Sent", tone: "neutral" },
  ACCEPTED: { label: "Accepted", tone: "info" },
  PREPARING: { label: "Cooking", tone: "warn" },
  READY: { label: "Ready", tone: "good" },
  SERVED: { label: "Served", tone: "good" },
  CANCELLED: { label: "Cancelled", tone: "bad" },
};

export function GuestTracker({
  status,
  onPayNow,
  onReviewNow,
}: {
  status: TableStatus;
  onPayNow: () => void;
  onReviewNow: () => void;
}) {
  const summary = status.summary ?? {
    subtotal: status.total,
    discount: 0,
    tax: 0,
    total: status.total,
    paid: 0,
    due: status.total,
    stage: status.items.length > 0 ? "PLACED" : "IDLE",
  };

  const stepIndex = STAGE_ORDER[summary.stage] ?? 0;
  const msg = STAGE_MESSAGE[summary.stage] ?? STAGE_MESSAGE.PLACED;

  return (
    <div className="space-y-5">
      {/* Live progress card */}
      <div className="rounded-2xl border border-border bg-muted/40 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              {summary.stage === "PREPARING" ? (
                <ChefHat className="size-5" />
              ) : summary.stage === "SERVED" || summary.stage === "PAID" ? (
                <Utensils className="size-5" />
              ) : (
                <Clock className="size-5" />
              )}
            </div>
            <div>
              <p className="font-heading text-base font-semibold">{msg.title}</p>
              <p className="text-xs text-muted-foreground">{msg.subtitle}</p>
            </div>
          </div>
          {status.orderNumbers.length > 0 && (
            <span className="shrink-0 rounded-full bg-card px-2.5 py-0.5 text-xs font-semibold ring-1 ring-border">
              #{status.orderNumbers.join(", #")}
            </span>
          )}
        </div>

        {summary.stage !== "IDLE" && (
          <div className="mt-4 grid grid-cols-5 gap-1.5">
            {STEPS.map((step, i) => {
              const done = stepIndex > i || summary.stage === "PAID" || summary.stage === "SERVED";
              const active = stepIndex === i && summary.stage !== "PAID";
              return (
                <div key={step.key} className="flex flex-col items-center gap-1.5 text-center">
                  <div
                    className={cn(
                      "flex size-7 items-center justify-center rounded-full text-xs font-semibold transition-colors",
                      done
                        ? "bg-primary text-primary-foreground"
                        : active
                          ? "bg-primary/15 text-primary ring-2 ring-primary"
                          : "bg-card text-muted-foreground ring-1 ring-border",
                    )}
                  >
                    {done ? <Check className="size-3.5" /> : i + 1}
                  </div>
                  <span className={cn("text-[11px] font-medium", done || active ? "text-foreground" : "text-muted-foreground")}>
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Itemized list */}
      {status.items.length > 0 && (
        <div>
          <h3 className="font-heading text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Items on your table
          </h3>
          <ul className="mt-2 divide-y rounded-2xl border border-border bg-card px-4">
            {status.items.map((item, idx) => {
              const stage = ITEM_STAGE[item.status] ?? ITEM_STAGE.NEW;
              return (
                <li key={item.id ?? idx} className="flex items-center gap-3 py-3 text-sm">
                  <span className="w-6 shrink-0 font-medium text-muted-foreground tabular-nums">
                    {item.quantity}×
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{item.name}</p>
                    {item.kitchenNote && (
                      <p className="text-xs text-muted-foreground">Note: {item.kitchenNote}</p>
                    )}
                  </div>
                  <Pill tone={stage.tone}>{stage.label}</Pill>
                  <span className="w-16 text-right font-medium tabular-nums">
                    {formatCurrency(item.lineTotal)}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Bill breakdown */}
      {summary.total > 0 && (
        <div className="rounded-2xl border border-border bg-card p-4 text-sm">
          <dl className="space-y-1.5">
            <div className="flex justify-between text-muted-foreground">
              <dt>Subtotal</dt>
              <dd className="tabular-nums">{formatCurrency(summary.subtotal)}</dd>
            </div>
            {summary.discount > 0 && (
              <div className="flex justify-between text-success">
                <dt>Discount</dt>
                <dd className="tabular-nums">−{formatCurrency(summary.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between text-muted-foreground">
              <dt>GST included</dt>
              <dd className="tabular-nums">{formatCurrency(summary.tax)}</dd>
            </div>
            {summary.paid > 0 && (
              <div className="flex justify-between text-success">
                <dt>Paid</dt>
                <dd className="tabular-nums">−{formatCurrency(summary.paid)}</dd>
              </div>
            )}
            <div className="flex items-baseline justify-between border-t border-border pt-2.5 font-heading text-lg font-semibold">
              <dt>{summary.due > 0 ? "Balance due" : "Total paid"}</dt>
              <dd className="tabular-nums">
                {formatCurrency(summary.due > 0 ? summary.due : summary.total)}
              </dd>
            </div>
          </dl>

          <div className="mt-4 flex flex-wrap gap-2">
            {summary.due > 0 && (
              <Button size="lg" className="h-11 flex-1" onClick={onPayNow}>
                <Wallet className="size-4" /> Pay {formatCurrency(summary.due)}
              </Button>
            )}
            {status.publicBillToken && (
              <Link
                href={`/bill/${status.publicBillToken}`}
                className={buttonVariants({ variant: "outline", size: "lg", className: "h-11" })}
              >
                <ReceiptText className="size-4" /> Full receipt
              </Link>
            )}
            {!status.feedbackGiven && (
              <Button variant="outline" size="lg" className="h-11" onClick={onReviewNow}>
                <CreditCard className="hidden" /> Rate & Review
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
