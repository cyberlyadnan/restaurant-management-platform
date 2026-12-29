"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BellRing,
  ChefHat,
  Droplets,
  ReceiptText,
  ShoppingBag,
  Sparkles,
  Star,
  Wallet,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Quantity } from "@/components/pos/quantity";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { api } from "@/lib/api";
import { formatCurrency, money } from "@/lib/format";
import type { GuestOrderingProps, TablePipelineStage, TableStatus } from "@/lib/guest-menu";
import { cn } from "@/lib/utils";
import { GuestPaySheet } from "./guest-pay-sheet";
import { GuestReviewSheet } from "./guest-review-sheet";
import { GuestTracker } from "./guest-tracker";

type HubTab = "cart" | "track" | "pay" | "review";

const REQUESTS = [
  { type: "WAITER", label: "Call waiter", icon: BellRing },
  { type: "WATER", label: "Water", icon: Droplets },
  { type: "BILL", label: "Ask bill", icon: ReceiptText },
  { type: "CLEANING", label: "Clean", icon: Sparkles },
] as const;

const PIPELINE_SHORT: Record<TablePipelineStage, string> = {
  IDLE: "No orders",
  PLACED: "Sent",
  ACCEPTED: "Accepted",
  PREPARING: "Cooking",
  READY: "Ready!",
  SERVED: "Served",
  BILLED: "Billed",
  PAID: "Paid",
};

/** Unified table hub: cart, live order progress, payment, waiter call, and reviews. */
export function GuestOrdering({
  qrToken,
  menu,
  cart,
  guest,
  onCartChange,
}: GuestOrderingProps) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<HubTab>("cart");
  const [orderNote, setOrderNote] = useState("");
  const key = ["guest-status", qrToken];

  const status = useQuery({
    queryKey: key,
    queryFn: () => api.get<TableStatus>(`/public/menu/${qrToken}/status`),
    refetchInterval: (q) => {
      const stage = q.state.data?.summary?.stage;
      return stage && stage !== "IDLE" && stage !== "PAID" ? 4_000 : 10_000;
    },
  });

  const fail = (error: unknown) =>
    toast.error(
      error instanceof Error
        ? error.message
        : "That did not go through. Please try again.",
    );

  const place = useMutation({
    mutationFn: () =>
      api.post(`/public/menu/${qrToken}/order`, {
        guestName: guest?.customer.name || "Guest",
        tableSessionToken: menu.tableSessionToken,
        guestSessionToken: guest?.guestSessionToken,
        ...(orderNote.trim() ? { notes: orderNote.trim() } : {}),
        items: cart.map((l) => ({
          menuItemId: l.dish.id,
          quantity: l.quantity,
          modifierIds: l.modifierIds,
        })),
      }),
    onSuccess: () => {
      onCartChange([]);
      setOrderNote("");
      toast.success("Sent to the kitchen!");
      queryClient.invalidateQueries({ queryKey: key });
      setTab("track");
    },
    onError: fail,
  });

  const ask = useMutation({
    mutationFn: (type: string) =>
      api.post(`/public/menu/${qrToken}/requests`, {
        type,
        guestSessionToken: guest?.guestSessionToken,
      }),
    onSuccess: () => {
      toast.success("We have notified our team!");
      queryClient.invalidateQueries({ queryKey: key });
    },
    onError: fail,
  });

  const count = cart.reduce((sum, l) => sum + l.quantity, 0);
  const cartTotal = cart.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0);
  const statusData = status.data;
  const ordered = statusData?.items ?? [];
  const due = statusData?.summary?.due ?? statusData?.total ?? 0;
  const stage = statusData?.summary?.stage ?? (ordered.length > 0 ? "PLACED" : "IDLE");

  const openTab = (next: HubTab) => {
    setTab(next);
    setOpen(true);
  };

  return (
    <>
      {/* Sticky Bottom Table Hub */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-12px_rgba(15,23,42,0.16)] backdrop-blur">
        <div className="mx-auto max-w-2xl space-y-2 px-3.5 py-2.5 sm:px-5">
          {/* Quick Service Action Row */}
          <div className="grid grid-cols-4 gap-1.5">
            {REQUESTS.map(({ type, label, icon: Icon }) => {
              const waiting = statusData?.openRequests.includes(type);
              return (
                <button
                  key={type}
                  type="button"
                  disabled={waiting || ask.isPending}
                  onClick={() => ask.mutate(type)}
                  className={cn(
                    "flex h-9 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-medium whitespace-nowrap transition-colors ring-1",
                    waiting
                      ? "bg-accent text-accent-foreground ring-primary/30"
                      : "bg-card text-muted-foreground ring-border hover:text-foreground",
                  )}
                >
                  <Icon className="size-3.5 shrink-0" />
                  <span className="truncate">{waiting ? "Notified" : label}</span>
                </button>
              );
            })}
          </div>

          {/* Primary Actions Row: Cart / Live Progress / Pay / Review */}
          <div className="flex items-center gap-2">
            {count > 0 && (
              <Button
                size="lg"
                className="h-11 flex-1 justify-between px-4 text-sm font-semibold"
                onClick={() => openTab("cart")}
              >
                <span className="flex items-center gap-1.5">
                  <ShoppingBag className="size-4" />
                  {count} {count === 1 ? "dish" : "dishes"}
                </span>
                <span className="tabular-nums">{money(cartTotal)} →</span>
              </Button>
            )}

            {ordered.length > 0 && (
              <Button
                size="lg"
                variant={count > 0 ? "outline" : "default"}
                className={cn("h-11 gap-1.5 px-3.5 text-sm", count === 0 && "flex-1 justify-between")}
                onClick={() => openTab("track")}
              >
                <span className="flex items-center gap-1.5">
                  <ChefHat className="size-4" />
                  <span>{count > 0 ? PIPELINE_SHORT[stage] : `Order · ${PIPELINE_SHORT[stage]}`}</span>
                </span>
                {count === 0 && (
                  <span className="tabular-nums">{formatCurrency(statusData?.total ?? 0)}</span>
                )}
              </Button>
            )}

            {due > 0 && (
              <Button
                size="lg"
                variant={count === 0 ? "secondary" : "outline"}
                className="h-11 gap-1.5 border border-primary/30 px-3.5 text-sm font-semibold text-primary"
                onClick={() => openTab("pay")}
              >
                <Wallet className="size-4" />
                <span>Pay</span>
              </Button>
            )}

            <Button
              size="lg"
              variant="outline"
              aria-label="Rate and Google review"
              className="h-11 gap-1.5 px-3 text-sm"
              onClick={() => openTab("review")}
            >
              <Star className="size-4 fill-marigold-400 text-marigold-400" />
              {count === 0 && ordered.length === 0 && <span>Review</span>}
            </Button>
          </div>
        </div>
      </div>

      {/* Unified Bottom Sheet with Tabs */}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="bottom"
          className="mx-auto max-w-2xl gap-0 rounded-t-3xl data-[side=bottom]:max-h-[90dvh]"
        >
          <SheetHeader className="border-b border-border pb-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <SheetTitle className="font-heading text-xl">{menu.tableName}</SheetTitle>
                <SheetDescription>
                  {guest ? `Checked in as ${guest.customer.name}` : menu.restaurantName}
                </SheetDescription>
              </div>
            </div>

            <div className="mt-2 grid grid-cols-4 gap-1.5 rounded-xl bg-muted p-1">
              {(
                [
                  { id: "cart", label: count > 0 ? `Cart (${count})` : "Cart" },
                  { id: "track", label: ordered.length > 0 ? "Progress" : "Orders" },
                  { id: "pay", label: due > 0 ? "Pay" : "Receipt" },
                  { id: "review", label: "Review" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "rounded-lg py-1.5 text-xs font-semibold transition-all",
                    tab === t.id
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </SheetHeader>

          <div className="scroll-slim min-h-0 flex-1 overflow-y-auto px-4 py-4 pb-6">
            {tab === "cart" && (
              <>
                {cart.length > 0 ? (
                  <>
                    <ul className="divide-y">
                      {cart.map((line) => (
                        <li key={line.key} className="flex items-center gap-3 py-3">
                          <div className="min-w-0 flex-1">
                            <p className="font-medium">{line.dish.name}</p>
                            {line.modifierLabel && (
                              <p className="text-xs text-muted-foreground">{line.modifierLabel}</p>
                            )}
                            <p className="text-sm text-muted-foreground tabular-nums">
                              {money(line.unitPrice * line.quantity)}
                            </p>
                          </div>
                          <Quantity
                            label={line.dish.name}
                            value={line.quantity}
                            onChange={(delta) =>
                              onCartChange(
                                cart
                                  .map((l) =>
                                    l.key === line.key
                                      ? { ...l, quantity: l.quantity + delta }
                                      : l,
                                  )
                                  .filter((l) => l.quantity > 0),
                              )
                            }
                          />
                        </li>
                      ))}
                    </ul>
                    <div className="mt-3 space-y-3 border-t border-border pt-3">
                      <Input
                        aria-label="Special instructions for the kitchen"
                        placeholder="Cooking note (e.g. less spicy, extra chutney)"
                        maxLength={250}
                        value={orderNote}
                        onChange={(e) => setOrderNote(e.target.value)}
                      />
                      <Button
                        size="lg"
                        className="h-12 w-full text-base"
                        disabled={place.isPending}
                        onClick={() => place.mutate()}
                      >
                        {place.isPending
                          ? "Sending to kitchen…"
                          : `Send to kitchen · ${money(cartTotal)}`}
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="py-10 text-center">
                    <ShoppingBag className="mx-auto size-10 text-muted-foreground/60" />
                    <p className="mt-3 font-heading text-base font-semibold">Your cart is empty</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Add dishes from the menu to send an order to the kitchen.
                    </p>
                    {ordered.length > 0 && (
                      <Button variant="outline" className="mt-4" onClick={() => setTab("track")}>
                        View active order progress
                      </Button>
                    )}
                  </div>
                )}
              </>
            )}

            {tab === "track" && statusData && (
              <GuestTracker
                status={statusData}
                onPayNow={() => setTab("pay")}
                onReviewNow={() => setTab("review")}
              />
            )}

            {tab === "pay" && statusData && (
              <GuestPaySheet
                qrToken={qrToken}
                status={statusData}
                guest={guest}
              />
            )}

            {tab === "review" && (
              <GuestReviewSheet
                qrToken={qrToken}
                restaurantName={menu.restaurantName}
                given={Boolean(statusData?.feedbackGiven)}
                googleReviewUrl={statusData?.googleReviewUrl ?? menu.googleReviewUrl ?? null}
                guest={guest}
              />
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
