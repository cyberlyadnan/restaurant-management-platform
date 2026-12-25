"use client";

import type { PaymentMethodDto } from "@nodedr-restaurant/types";
import { ArrowLeft, Banknote, BookUser, CheckCircle2, CreditCard, Printer, QrCode, Split, Wallet } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { toast } from "sonner";
import { Field, Segmented } from "@/components/kit/form";
import { LoadError } from "@/components/kit/page";
import { NO_EXTRAS, type CheckoutExtras } from "@/components/pos/checkout-types";
import { SplitBillDialog } from "@/components/pos/split-bill-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { BillActions, CheckoutExtrasFields } from "@/editions/slots/professional";
import { PayOnAccount } from "@/editions/slots/premium";
import { useCurrentUser } from "@/hooks/use-auth";
import { useEntitlements } from "@/hooks/use-entitlements";
import { useCancelOrder, useCheckoutOrder, useOrder, type CreatedOrder, type OrderCustomer, type OrderDetail } from "@/hooks/use-orders";
import { useSettings } from "@/hooks/use-settings";
import { formatCurrency, humanize } from "@/lib/format";
import { openKotPrint, openReceiptPrint } from "@/lib/print";
import { round2 } from "@/lib/pricing-preview";
import { upiLink } from "@/lib/upi";
import { cn } from "@/lib/utils";

const METHODS: { id: PaymentMethodDto; label: string; icon: React.ElementType }[] = [
  { id: "CASH", label: "Cash", icon: Banknote },
  { id: "UPI", label: "UPI", icon: QrCode },
  { id: "CARD", label: "Card", icon: CreditCard },
  { id: "WALLET", label: "Wallet", icon: Wallet },
];

interface CheckoutPanelProps {
  orderId: string;
  branchId: string | null;
  initialCustomer?: OrderCustomer | null;
  onBack: () => void;
  onDone: () => void;
}

export function CheckoutPanel(props: CheckoutPanelProps) {
  const order = useOrder(props.branchId, props.orderId);
  if (order.data) return <Checkout {...props} key={props.orderId} order={order.data} />;
  if (order.error) return <LoadError error={order.error} retry={() => order.refetch()} />;
  return (
    <div className="space-y-3 p-4">
      <Skeleton className="h-10" />
      <Skeleton className="h-40" />
      <Skeleton className="h-24" />
    </div>
  );
}

function Checkout({ order, branchId, initialCustomer, onBack, onDone }: CheckoutPanelProps & { order: OrderDetail }) {
  const user = useCurrentUser().data?.user;
  const { data: settings } = useSettings(branchId);
  const checkout = useCheckoutOrder(branchId);
  const cancel = useCancelOrder(branchId);

  const { has } = useEntitlements();
  const methods = PayOnAccount && has("house_accounts") ? [...METHODS, { id: "HOUSE_ACCOUNT" as const, label: "Account", icon: BookUser }] : METHODS;
  const [method, setMethod] = useState<PaymentMethodDto>("CASH");
  const [accountId, setAccountId] = useState("");
  const [discount, setDiscount] = useState({ kind: "PERCENT" as "PERCENT" | "FLAT", value: "" });
  const [tip, setTip] = useState("");
  const [received, setReceived] = useState("");
  const [extras, setExtras] = useState<CheckoutExtras>({ ...NO_EXTRAS, customer: initialCustomer ?? null });
  const [splitting, setSplitting] = useState(false);
  const [settled, setSettled] = useState<{ order: CreatedOrder; change: number } | null>(null);

  // A preview only: the server works the bill out again from its own prices.
  const subtotal = Number(order.subtotal);
  const pointValue = Number(settings?.restaurant.loyaltyPointValue ?? 1);
  const typed = Math.max(0, Number(discount.value) || 0);
  const manual = round2(Math.min(subtotal, discount.kind === "PERCENT" ? (subtotal * Math.min(typed, 100)) / 100 : typed));
  const afterDiscounts = round2(Math.max(0, subtotal - manual - (extras.offer?.amount ?? 0) - extras.memberDiscount));
  const pointsOff = round2(Math.min(extras.points * pointValue, afterDiscounts));
  const tipAmount = Math.max(0, Number(tip) || 0);
  const total = round2(afterDiscounts - pointsOff + tipAmount);
  const paid = round2((order.payments ?? []).reduce((sum, p) => sum + Number(p.amount), 0));
  const card = extras.giftCard ? round2(Math.min(extras.giftCard.balance, Math.max(0, total - paid))) : 0;
  const due = round2(Math.max(0, total - paid - card));
  const cash = Number(received) || 0;
  const change = method === "CASH" && cash > due ? round2(cash - due) : 0;
  const adjusted = manual > 0 || pointsOff > 0 || tipAmount > 0 || !!extras.offer || !!extras.giftCard || extras.memberDiscount > 0;
  const vpa = settings?.branch.upiVpa;

  const settle = () =>
    checkout.mutate(
      {
        orderId: order.id,
        dto: {
          customerId: extras.customer?.id,
          ...(discount.kind === "PERCENT" ? { discountPercent: Math.min(typed, 100) } : { discountFlat: manual }),
          tipAmount,
          loyaltyPointsToRedeem: extras.points > 0 ? extras.points : undefined,
          offerCode: extras.offer?.code,
          giftCardCode: extras.giftCard?.code,
          useMembership: extras.memberDiscount > 0 || undefined,
          payments: due > 0 ? [{ method, amount: due, reference: method === "HOUSE_ACCOUNT" ? accountId : undefined }] : [],
        },
      },
      {
        onSuccess: (result) => setSettled({ order: result, change }),
        onError: (err) => toast.error(err instanceof Error ? err.message : "The bill could not be settled"),
      },
    );

  if (settled) {
    return (
      <div className="flex h-full flex-col overflow-y-auto p-6">
        <div className="my-auto text-center">
          <CheckCircle2 className="mx-auto size-10 text-success" strokeWidth={1.6} />
          <p className="mt-3 text-sm text-muted-foreground">Bill #{order.orderNumber.split("-").pop()} settled</p>
          <p className="font-heading text-4xl font-semibold tracking-tight">{formatCurrency(settled.order.totalAmount)}</p>
          {settled.change > 0 && (
            <p className="mx-auto mt-4 w-fit rounded-lg bg-marigold-100 px-4 py-2 text-base font-semibold text-marigold-700 dark:bg-marigold-400/15 dark:text-marigold-300">
              Give back {formatCurrency(settled.change)}
            </p>
          )}
          <div className="mx-auto mt-6 grid max-w-xs gap-2">
            {branchId && (
              <>
                <Button variant="outline" size="lg" onClick={() => openReceiptPrint(order.id, branchId)}>
                  <Printer /> Print bill
                </Button>
                <BillActions branchId={branchId} orderId={order.id} orderNumber={order.orderNumber} total={Number(settled.order.totalAmount)} />
              </>
            )}
            <Button size="lg" onClick={onDone} autoFocus>
              Next order
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const quickCash = [...new Set([due, ...[50, 100, 500, 2000].map((n) => Math.ceil(due / n) * n)])].filter((n) => n > 0).slice(0, 4);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-2 border-b px-3 py-2.5">
        <Button variant="ghost" size="icon" aria-label="Back" onClick={onBack}>
          <ArrowLeft />
        </Button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-heading text-base leading-tight font-semibold">
            {order.table ? order.table.name || `Table ${order.table.number}` : order.guestName || humanize(order.type)}
          </p>
          <p className="text-xs text-muted-foreground">#{order.orderNumber}</p>
        </div>
        {branchId && (
          <Button variant="outline" size="sm" onClick={() => openKotPrint(order.id, branchId)}>
            <Printer /> KOT
          </Button>
        )}
      </div>

      <div className="scroll-slim min-h-0 flex-1 space-y-5 overflow-y-auto p-4">
        <ul className="space-y-1.5 text-sm">
          {order.items
            .filter((item) => item.status !== "CANCELLED")
            .map((item) => (
              <li key={item.id} className="flex gap-3">
                <span className="w-6 shrink-0 text-muted-foreground tabular-nums">{item.quantity}×</span>
                <span className="min-w-0 flex-1 break-words">
                  {item.nameSnapshot}
                  {item.modifiers.length > 0 && <span className="text-muted-foreground"> ({item.modifiers.map((m) => m.nameSnapshot).join(", ")})</span>}
                </span>
                <span className="tabular-nums">{formatCurrency(item.lineTotal)}</span>
              </li>
            ))}
        </ul>

        <CheckoutExtrasFields branchId={branchId} subtotal={subtotal} payable={afterDiscounts} pointValue={pointValue} value={extras} onChange={setExtras} />

        <div className="grid grid-cols-[3fr_2fr] gap-3">
          {user?.permissions.includes("discounts.apply") && (
            <Field label="Discount">
              {(id) => (
                <div className="flex gap-1.5">
                  <Input id={id} type="number" min="0" inputMode="decimal" placeholder="0" value={discount.value} onChange={(e) => setDiscount({ ...discount, value: e.target.value })} />
                  <Segmented
                    label="Discount type"
                    className="shrink-0"
                    value={discount.kind}
                    onChange={(kind) => setDiscount({ ...discount, kind })}
                    options={[
                      { value: "PERCENT", label: "%" },
                      { value: "FLAT", label: "₹" },
                    ]}
                  />
                </div>
              )}
            </Field>
          )}
          <Field label="Tip">{(id) => <Input id={id} type="number" min="0" inputMode="decimal" placeholder="0" value={tip} onChange={(e) => setTip(e.target.value)} />}</Field>
        </div>

        <div>
          <p className="mb-1.5 text-sm font-medium">Paid by</p>
          <div className={cn("grid gap-2", methods.length > 4 ? "grid-cols-5" : "grid-cols-4")} role="radiogroup" aria-label="Payment method">
            {methods.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={method === id}
                onClick={() => setMethod(id)}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1 rounded-xl border text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  method === id ? "border-primary bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-5" strokeWidth={1.8} /> {label}
              </button>
            ))}
          </div>

          {method === "CASH" && due > 0 && (
            <div className="mt-3 rounded-xl bg-muted p-3">
              <div className="flex items-center gap-2">
                <Input type="number" inputMode="decimal" min="0" aria-label="Cash received" placeholder="Cash received" value={received} onChange={(e) => setReceived(e.target.value)} />
                <p className="w-32 shrink-0 text-right text-sm text-muted-foreground">
                  Change <span className="block font-heading text-lg leading-tight font-semibold text-foreground">{formatCurrency(change)}</span>
                </p>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {quickCash.map((amount) => (
                  <button key={amount} type="button" onClick={() => setReceived(String(amount))} className="h-8 rounded-md bg-card px-2.5 text-sm font-medium tabular-nums ring-1 ring-border hover:ring-primary/50">
                    {amount === due ? "Exact" : `₹${amount}`}
                  </button>
                ))}
              </div>
            </div>
          )}
          {PayOnAccount && method === "HOUSE_ACCOUNT" && due > 0 && <PayOnAccount due={due} value={accountId} onChange={setAccountId} />}
          {method === "UPI" && due > 0 && (
            <div className="mt-3 flex items-center gap-4 rounded-xl bg-muted p-3 text-sm">
              {vpa ? (
                <>
                  <span className="rounded-lg bg-white p-2">
                    <QRCodeSVG value={upiLink({ vpa, name: settings!.restaurant.name, amount: due, note: `Bill ${order.orderNumber}` })} size={104} />
                  </span>
                  <p className="text-muted-foreground">
                    Ask the guest to scan. {formatCurrency(due)} is already filled in.
                    <span className="mt-1 block text-foreground">Settle the bill once the money arrives.</span>
                  </p>
                </>
              ) : (
                <p className="text-muted-foreground">Add your UPI ID in Settings to show a QR with the amount filled in.</p>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
          <Button variant="outline" size="sm" disabled={adjusted} onClick={() => setSplitting(true)}>
            <Split /> Split the bill
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            disabled={cancel.isPending || paid > 0}
            onClick={() => {
              if (!confirm(`Cancel order #${order.orderNumber}? The kitchen ticket is cancelled too.`)) return;
              cancel.mutate(order.id, {
                onSuccess: () => {
                  toast.success("Order cancelled");
                  onDone();
                },
                onError: (err) => toast.error(err instanceof Error ? err.message : "Could not cancel the order"),
              });
            }}
          >
            Cancel order
          </Button>
          {adjusted && <p className="w-full text-xs text-muted-foreground">Clear discounts, offers and tips to split the bill between guests.</p>}
        </div>
      </div>

      <div className="space-y-3 border-t p-4">
        <dl className="space-y-1 text-sm">
          <Line label={`Subtotal, with ${formatCurrency(order.taxAmount)} tax`} value={subtotal} />
          {manual > 0 && <Line label="Discount" value={-manual} />}
          {extras.offer && <Line label={`Offer ${extras.offer.code}`} value={-extras.offer.amount} />}
          {extras.memberDiscount > 0 && <Line label="Membership" value={-extras.memberDiscount} />}
          {pointsOff > 0 && <Line label={`${extras.points} points`} value={-pointsOff} />}
          {tipAmount > 0 && <Line label="Tip" value={tipAmount} />}
          {card > 0 && <Line label="Gift card" value={-card} />}
          {paid > 0 && <Line label="Already paid" value={-paid} />}
        </dl>
        <Button size="lg" className="h-12 w-full text-base" disabled={checkout.isPending || (due > 0 && method === "HOUSE_ACCOUNT" && !accountId)} onClick={settle}>
          {checkout.isPending ? "Settling…" : due > 0 ? `Settle ${formatCurrency(due)}` : "Close the bill"}
        </Button>
      </div>

      {splitting && (
        <SplitBillDialog
          onOpenChange={setSplitting}
          order={order}
          branchId={branchId}
          due={due}
          onFullyPaid={(result) => {
            setSplitting(false);
            setSettled({ order: result, change: 0 });
          }}
        />
      )}
    </div>
  );
}

function Line({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="tabular-nums">{value < 0 ? `−${formatCurrency(-value)}` : formatCurrency(value)}</dd>
    </div>
  );
}
