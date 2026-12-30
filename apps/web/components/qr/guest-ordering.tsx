"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BellRing, Check, ChevronRight, CookingPot, Droplets, NotebookPen, Plus, ReceiptText, ShoppingBag, Sparkles, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { CartLines } from "@/components/guest/cart-lines";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import type { GuestHub, GuestOrderingProps, TablePipelineStage, TableStatus } from "@/lib/guest-menu";
import { cn } from "@/lib/utils";
import { GuestPaySheet } from "./guest-pay-sheet";
import { GuestReviewSheet } from "./guest-review-sheet";
import { GuestTracker } from "./guest-tracker";

const REQUESTS: { type: string; label: string; note: string; icon: LucideIcon }[] = [
  { type: "WAITER", label: "Call a waiter", note: "Someone comes to your table", icon: BellRing },
  { type: "WATER", label: "Water, please", note: "A refill for the table", icon: Droplets },
  { type: "CLEANING", label: "Clean the table", note: "A quick wipe", icon: Sparkles },
  { type: "BILL", label: "Bring the bill", note: "On paper, at your table", icon: ReceiptText },
];

const STAGE: Partial<Record<TablePipelineStage, string>> = { PLACED: "Sent", ACCEPTED: "Accepted", PREPARING: "Cooking", READY: "Ready", SERVED: "Served", BILLED: "Billed", PAID: "Paid" };

const TITLES: Record<GuestHub, { title: string; hint: (table: string) => string }> = {
  cart: { title: "Your order", hint: (table) => `Goes to the kitchen from ${table}` },
  orders: { title: "On your table", hint: (table) => `${table}, updated live` },
  call: { title: "Need something?", hint: () => "One tap and the team knows" },
  bill: { title: "Your bill", hint: (table) => table },
  review: { title: "How was it?", hint: () => "The team reads every note" },
};

/** The app-style bar at the foot of the QR menu, and the sheets it opens. */
export function GuestOrdering({ qrToken, menu, cart, guest, onCartChange, hub, onHubChange, onNeedGuest }: GuestOrderingProps) {
  const queryClient = useQueryClient();
  const [orderNote, setOrderNote] = useState("");
  // The sheet keeps its last content while it slides away.
  const [last, setLast] = useState<GuestHub>("cart");
  if (hub && hub !== last) setLast(hub);
  const view = hub ?? last;
  const key = ["guest-status", qrToken];

  const status = useQuery({
    queryKey: key,
    queryFn: async () => {
      // The bill this phone has watched. Once paid, only its own guests still see it.
      const store = `restropulse_bill_${qrToken}`;
      const bill = localStorage.getItem(store);
      const now = await api.get<TableStatus>(`/public/menu/${qrToken}/status${bill ? `?bill=${encodeURIComponent(bill)}` : ""}`);
      if (now.publicBillToken) localStorage.setItem(store, now.publicBillToken);
      else localStorage.removeItem(store);
      return now;
    },
    refetchInterval: (q) => {
      const stage = q.state.data?.summary?.stage;
      return (stage && stage !== "IDLE" && stage !== "PAID") || q.state.data?.openRequests.length ? 4_000 : 10_000;
    },
  });
  const fail = (error: unknown) => toast.error(error instanceof Error ? error.message : "That did not go through. Please try again.");

  const place = useMutation({
    mutationFn: () =>
      api.post(`/public/menu/${qrToken}/order`, {
        guestName: guest?.customer.name || "Guest",
        tableSessionToken: menu.tableSessionToken,
        guestSessionToken: guest?.guestSessionToken,
        ...(orderNote.trim() ? { notes: orderNote.trim() } : {}),
        items: cart.map((l) => ({ menuItemId: l.dish.id, quantity: l.quantity, modifierIds: l.modifierIds })),
      }),
    onSuccess: () => {
      onCartChange([]);
      setOrderNote("");
      toast.success("Your order is with the kitchen");
      queryClient.invalidateQueries({ queryKey: key });
      onHubChange("orders");
    },
    onError: fail,
  });
  const ask = useMutation({
    mutationFn: (type: string) => api.post(`/public/menu/${qrToken}/requests`, { type, guestSessionToken: guest?.guestSessionToken }),
    onSuccess: () => {
      toast.success("The team has been told");
      queryClient.invalidateQueries({ queryKey: key });
    },
    onError: fail,
  });

  const count = cart.reduce((sum, l) => sum + l.quantity, 0);
  const cartTotal = cart.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0);
  const data = status.data;
  const ordered = data?.items.length ?? 0;
  const due = data?.summary?.due ?? data?.total ?? 0;
  const stage = data?.summary?.stage ?? (ordered > 0 ? "PLACED" : "IDLE");
  const waiting = data?.openRequests ?? [];
  const requestOf = (type: string) => data?.requestDetails?.find((r) => r.type === type);
  // Green only for a moment after a call. Then the guest can call again, even if nobody has marked it done.
  const justTold = (type: string) => waiting.includes(type) && !requestOf(type)?.canAskAgain;
  const change = (lineKey: string, delta: number) => onCartChange(cart.map((l) => (l.key === lineKey ? { ...l, quantity: l.quantity + delta } : l)).filter((l) => l.quantity > 0));

  const tabs: { id: GuestHub | null; label: string; icon: LucideIcon; badge?: string | boolean }[] = [
    { id: null, label: "Menu", icon: UtensilsCrossed },
    { id: "orders", label: "My order", icon: CookingPot, badge: ordered > 0 ? STAGE[stage] : undefined },
    { id: "call", label: "Call", icon: BellRing, badge: REQUESTS.some((r) => justTold(r.type)) },
    { id: "bill", label: due > 0 ? money(due) : "Bill", icon: ReceiptText },
  ];

  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-xl">
        {count > 0 && (
          <div className="px-3 pb-2.5">
            <button type="button" onClick={() => onHubChange("cart")} className="flex h-14 w-full animate-in items-center gap-3 rounded-2xl bg-primary px-4 text-left text-primary-foreground shadow-[0_14px_30px_-12px_rgb(0_0_0/0.5)] outline-none duration-300 slide-in-from-bottom-4 fade-in focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:animate-none">
              <ShoppingBag className="size-5" />
              <span className="flex-1 leading-tight">
                <span className="block text-base font-bold tabular-nums">{money(cartTotal)}</span>
                <span className="block text-xs">{count} {count === 1 ? "dish" : "dishes"} added</span>
              </span>
              <span className="flex items-center gap-0.5 font-semibold">View order <ChevronRight className="size-5" /></span>
            </button>
          </div>
        )}
        <nav aria-label="Table" className="grid grid-cols-4 border-t bg-card pb-[env(safe-area-inset-bottom)] sm:border-x">
          {tabs.map(({ id, label, icon: Icon, badge }) => {
            const active = hub === id;
            return (
              <button key={label} type="button" aria-current={active ? "page" : undefined} onClick={() => (id === null ? (onHubChange(null), window.scrollTo({ top: 0, behavior: "smooth" })) : onHubChange(id))} className={cn("relative flex h-16 min-w-0 flex-col items-center justify-center gap-1 text-xs font-medium outline-none focus-visible:bg-muted", active ? "text-primary" : "text-muted-foreground")}>
                {active && <span className="absolute inset-x-6 top-0 h-[3px] rounded-b-full bg-primary" />}
                <span className="relative">
                  <Icon className="size-[1.35rem]" strokeWidth={active ? 2.4 : 2} />
                  {badge === true && <span className="absolute -top-0.5 -right-1 size-2.5 rounded-full border-2 border-card bg-destructive" />}
                  {typeof badge === "string" && <span className="absolute -top-2 left-3.5 rounded-full bg-sidebar-primary px-1.5 text-[0.65rem] leading-4 font-bold whitespace-nowrap text-sidebar-primary-foreground">{badge}</span>}
                </span>
                <span className="max-w-full truncate px-1 tabular-nums">{label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <Sheet open={hub !== null} onOpenChange={(open) => !open && onHubChange(null)}>
        <SheetContent side="bottom" className="mx-auto max-w-xl gap-0 rounded-t-3xl bg-background p-0 data-[side=bottom]:max-h-[90dvh] data-[side=bottom]:border-0">
          <div className="px-5 pt-5 pb-3">
            <SheetTitle className="text-xl tracking-tight">{TITLES[view].title}</SheetTitle>
            <SheetDescription>{TITLES[view].hint(menu.tableName)}</SheetDescription>
          </div>
          <div className="scroll-slim min-h-0 flex-1 overflow-y-auto px-4 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
            {view === "cart" &&
              (count === 0 ? (
                <Empty icon={ShoppingBag} title="Nothing added yet" text="Dishes you add from the menu wait here until you send them." action="Back to the menu" onAction={() => onHubChange(null)} />
              ) : (
                <div className="space-y-3">
                  <section className="rounded-2xl border bg-card px-4 pt-1 pb-3 shadow-card">
                    <CartLines cart={{ cart, change }} />
                    <button type="button" onClick={() => onHubChange(null)} className="flex h-10 items-center gap-1.5 text-sm font-semibold text-primary"><Plus className="size-4" /> Add more dishes</button>
                    <label className="mt-1 flex items-center gap-2.5 rounded-xl bg-muted px-3">
                      <NotebookPen className="size-4 shrink-0 text-muted-foreground" />
                      <input aria-label="A note for the kitchen" placeholder="A note for the kitchen, like less spicy" maxLength={250} value={orderNote} onChange={(e) => setOrderNote(e.target.value)} className="h-11 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-sm placeholder:text-muted-foreground" />
                    </label>
                  </section>
                  <section className="rounded-2xl border bg-card p-4 text-sm shadow-card">
                    <h3 className="font-heading text-base font-semibold">Bill summary</h3>
                    <dl className="mt-3 space-y-2">
                      <div className="flex justify-between"><dt className="text-muted-foreground">{count} {count === 1 ? "dish" : "dishes"}</dt><dd className="tabular-nums">{money(cartTotal)}</dd></div>
                      <div className="flex justify-between"><dt className="text-muted-foreground">GST</dt><dd>Included</dd></div>
                      <div className="flex justify-between border-t border-dashed pt-3 text-base font-semibold"><dt>To pay after your meal</dt><dd className="tabular-nums">{money(cartTotal)}</dd></div>
                    </dl>
                    {!!menu.activeOffers?.length && <p className="mt-3 rounded-xl bg-accent px-3 py-2.5 text-accent-foreground">Have an offer code? Say it when you pay and it comes off the bill.</p>}
                  </section>
                </div>
              ))}

            {view === "orders" &&
              (ordered > 0 && data ? (
                <GuestTracker status={data} onPayNow={() => onHubChange("bill")} onReviewNow={() => onHubChange("review")} />
              ) : (
                <Empty icon={CookingPot} title="No order yet" text="Once you send an order, you can watch it being cooked here." action="Look at the menu" onAction={() => onHubChange(null)} />
              ))}

            {view === "call" && (
              <ul className="grid grid-cols-2 gap-3">
                {REQUESTS.map(({ type, label, note, icon: Icon }) => {
                  const told = justTold(type);
                  const again = !told && waiting.includes(type);
                  const coming = requestOf(type)?.acceptedByName;
                  return (
                    <li key={type}>
                      <button type="button" disabled={told || ask.isPending} onClick={() => ask.mutate(type)} className={cn("flex h-full w-full flex-col items-start rounded-2xl border bg-card p-4 text-left shadow-card outline-none transition-transform active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-ring", told && "border-primary bg-accent")}>
                        <span className={cn("flex size-12 items-center justify-center rounded-2xl", told ? "bg-primary text-primary-foreground" : "bg-accent text-accent-foreground")}>{told ? <Check className="size-6" /> : <Icon className="size-6" />}</span>
                        <span className="mt-4 text-base font-semibold">{label}</span>
                        <span className="mt-0.5 text-sm text-muted-foreground">{coming ? `${coming} is coming${again ? ". Tap to call again" : ""}` : told ? "We have told the team" : again ? "Already told. Tap to call again" : note}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {view === "bill" &&
              (data && (ordered > 0 || due > 0) ? (
                <GuestPaySheet qrToken={qrToken} status={data} guest={guest} />
              ) : (
                <Empty icon={ReceiptText} title="No bill yet" text="Your bill builds up here as you order. You can pay from this screen too." action="Look at the menu" onAction={() => onHubChange(null)} />
              ))}

            {view === "review" && <GuestReviewSheet qrToken={qrToken} restaurantName={menu.restaurantName} given={Boolean(data?.feedbackGiven)} googleReviewUrl={data?.googleReviewUrl ?? menu.googleReviewUrl ?? null} guest={guest} />}
          </div>
          {view === "cart" && count > 0 && (
            <div className="border-t bg-card px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.9rem)]">
              {guest && <p className="mb-2.5 text-center text-sm text-muted-foreground">Ordering as <span className="font-medium text-foreground">{guest.customer.name}</span></p>}
              <Button className="h-13 w-full rounded-2xl text-base font-semibold" disabled={place.isPending} onClick={() => (guest ? place.mutate() : onNeedGuest())}>
                {place.isPending ? "Sending to the kitchen…" : guest ? `Send to the kitchen, ${money(cartTotal)}` : "Continue"}
              </Button>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}

function Empty({ icon: Icon, title, text, action, onAction }: { icon: LucideIcon; title: string; text: string; action: string; onAction: () => void }) {
  return (
    <div className="flex flex-col items-center px-4 pt-6 pb-8 text-center">
      <span className="flex size-20 items-center justify-center rounded-full bg-accent text-accent-foreground"><Icon className="size-9" strokeWidth={1.7} /></span>
      <p className="mt-5 font-heading text-lg font-semibold">{title}</p>
      <p className="mt-1 max-w-xs text-sm text-muted-foreground">{text}</p>
      <Button variant="outline" className="mt-5 h-11 rounded-xl px-5" onClick={onAction}>{action}</Button>
    </div>
  );
}
