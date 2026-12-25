"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BellRing, Droplets, ReceiptText } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Pill, type Tone } from "@/components/kit/page";
import { Quantity } from "@/components/pos/quantity";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import type { GuestOrderingProps } from "@/lib/guest-menu";

interface TableStatus {
  total: number;
  orderNumbers: string[];
  items: { name: string; quantity: number; lineTotal: number; status: string }[];
  openRequests: string[];
}
const STAGE: Record<string, { label: string; tone: Tone }> = {
  NEW: { label: "Sent", tone: "neutral" },
  ACCEPTED: { label: "Accepted", tone: "info" },
  PREPARING: { label: "Cooking", tone: "warn" },
  READY: { label: "On its way", tone: "good" },
  SERVED: { label: "Served", tone: "good" },
  CANCELLED: { label: "Cancelled", tone: "bad" },
};
const REQUESTS = [
  { type: "WAITER", label: "Call a waiter", icon: BellRing },
  { type: "WATER", label: "Water", icon: Droplets },
  { type: "BILL", label: "Bill, please", icon: ReceiptText },
] as const;

/** Cart, order progress and call buttons for a guest at the table. */
export function GuestOrdering({ qrToken, menu, cart, onCartChange }: GuestOrderingProps) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const key = ["guest-status", qrToken];
  const status = useQuery({ queryKey: key, queryFn: () => api.get<TableStatus>(`/public/menu/${qrToken}/status`), refetchInterval: 8_000 });
  const fail = (error: unknown) => toast.error(error instanceof Error ? error.message : "That did not go through. Please try again.");

  const place = useMutation({
    mutationFn: () =>
      api.post(`/public/menu/${qrToken}/order`, {
        guestName: name.trim() || "Guest",
        tableSessionToken: menu.tableSessionToken,
        items: cart.map((l) => ({ menuItemId: l.dish.id, quantity: l.quantity, modifierIds: l.modifierIds })),
      }),
    onSuccess: () => {
      onCartChange([]);
      toast.success("Sent to the kitchen");
      queryClient.invalidateQueries({ queryKey: key });
    },
    onError: fail,
  });
  const ask = useMutation({
    mutationFn: (type: string) => api.post(`/public/menu/${qrToken}/requests`, { type }),
    onSuccess: () => {
      toast.success("We have told the team");
      queryClient.invalidateQueries({ queryKey: key });
    },
    onError: fail,
  });

  const count = cart.reduce((sum, l) => sum + l.quantity, 0);
  const cartTotal = cart.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0);
  const ordered = status.data?.items ?? [];

  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-card pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto max-w-2xl space-y-2.5 px-4 py-3 sm:px-5">
          <div className="flex gap-2">
            {REQUESTS.map(({ type, label, icon: Icon }) => {
              const waiting = status.data?.openRequests.includes(type);
              return (
                <button key={type} type="button" disabled={waiting || ask.isPending} onClick={() => ask.mutate(type)} className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg text-xs font-medium whitespace-nowrap text-muted-foreground ring-1 ring-border hover:text-foreground disabled:bg-accent disabled:text-accent-foreground">
                  <Icon className="size-3.5" /> {waiting ? "Coming" : label}
                </button>
              );
            })}
          </div>
          {(count > 0 || ordered.length > 0) && (
            <Button size="lg" className="h-12 w-full justify-between px-5 text-base" variant={count > 0 ? "default" : "outline"} onClick={() => setOpen(true)}>
              {count > 0 ? <><span>{count} {count === 1 ? "dish" : "dishes"}</span><span>Review order, {money(cartTotal)}</span></> : <><span>Your order</span><span>{money(status.data?.total)}</span></>}
            </Button>
          )}
        </div>
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="mx-auto max-w-2xl gap-0 rounded-t-2xl data-[side=bottom]:max-h-[88dvh]">
          <SheetHeader>
            <SheetTitle className="font-heading text-xl">{menu.tableName}</SheetTitle>
            <SheetDescription>{cart.length ? "Check it over, then send it to the kitchen." : "What you have ordered so far."}</SheetDescription>
          </SheetHeader>
          <div className="scroll-slim min-h-0 flex-1 overflow-y-auto px-4 pb-4">
            {cart.length > 0 && (
              <>
                <ul className="divide-y">
                  {cart.map((line) => (
                    <li key={line.key} className="flex items-center gap-3 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">{line.dish.name}</p>
                        {line.modifierLabel && <p className="text-xs text-muted-foreground">{line.modifierLabel}</p>}
                        <p className="text-muted-foreground tabular-nums">{money(line.unitPrice * line.quantity)}</p>
                      </div>
                      <Quantity label={line.dish.name} value={line.quantity} onChange={(delta) => onCartChange(cart.map((l) => (l.key === line.key ? { ...l, quantity: l.quantity + delta } : l)).filter((l) => l.quantity > 0))} />
                    </li>
                  ))}
                </ul>
                {ordered.length === 0 && <Input aria-label="Your name" placeholder="Your name (optional)" autoComplete="given-name" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} className="mt-3 h-11 text-base" />}
                <Button size="lg" className="mt-3 h-12 w-full text-base" disabled={place.isPending} onClick={() => place.mutate()}>
                  {place.isPending ? "Sending…" : `Send to kitchen, ${money(cartTotal)}`}
                </Button>
              </>
            )}
            {ordered.length > 0 && (
              <>
                <h3 className="mt-6 font-heading text-base font-semibold">Already ordered</h3>
                <ul className="mt-1 divide-y">
                  {ordered.map((item, index) => {
                    const stage = STAGE[item.status] ?? STAGE.NEW;
                    return (
                      <li key={index} className="flex items-center gap-3 py-2.5">
                        <span className="w-6 text-muted-foreground tabular-nums">{item.quantity}×</span>
                        <span className="min-w-0 flex-1">{item.name}</span>
                        <Pill tone={stage.tone}>{stage.label}</Pill>
                        <span className="w-16 text-right tabular-nums">{money(item.lineTotal)}</span>
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-2 flex justify-between border-t pt-3 font-semibold"><span>So far, tax included</span><span className="tabular-nums">{money(status.data?.total)}</span></p>
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
