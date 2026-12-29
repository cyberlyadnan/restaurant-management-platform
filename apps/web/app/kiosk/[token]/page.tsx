"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { ShoppingBag, UtensilsCrossed } from "lucide-react";
import { DishImage } from "@/components/guest/dish-image";
import { QRCodeSVG } from "qrcode.react";
import { use, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { CartLines } from "@/components/guest/cart-lines";
import { useGuestCart, type GuestCart } from "@/components/guest/use-guest-cart";
import { Photo } from "@/components/kit/photo";
import { EmptyState } from "@/components/kit/page";
import { DietaryBadge } from "@/components/pos/dietary-badge";
import { ModifierPickerDialog } from "@/components/pos/modifier-picker-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import type { GuestDish, GuestMenu } from "@/lib/guest-menu";
import { upiLink } from "@/lib/upi";
import { cn } from "@/lib/utils";

interface Kiosk { restaurantName: string; logoUrl: string | null; branchName: string; categories: GuestMenu["categories"] }
interface Placed { orderNumber: string; total: number; upiVpa: string | null }
const IDLE_MS = 75_000;
const DONE_MS = 25_000;

/** Full-screen ordering for a tablet at the counter. Returns to the start by itself. */
export default function KioskPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const { data, error } = useQuery({ queryKey: ["kiosk", token], queryFn: () => api.get<Kiosk>(`/public/kiosk/${token}`), refetchInterval: 120_000, retry: false });
  const cart = useGuestCart();
  const [eatIn, setEatIn] = useState<boolean | null>(null);
  const [placed, setPlaced] = useState<Placed | null>(null);
  const reset = () => {
    cart.setCart([]);
    setEatIn(null);
    setPlaced(null);
  };

  // Someone who walks away leaves a clean screen for the next guest.
  const active = eatIn !== null;
  const again = useRef(reset);
  useEffect(() => {
    again.current = reset;
  });
  useEffect(() => {
    if (!active) return;
    let timer: ReturnType<typeof setTimeout>;
    const restart = () => {
      clearTimeout(timer);
      timer = setTimeout(() => again.current(), placed ? DONE_MS : IDLE_MS);
    };
    restart();
    window.addEventListener("pointerdown", restart);
    window.addEventListener("keydown", restart);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointerdown", restart);
      window.removeEventListener("keydown", restart);
    };
  }, [active, placed]);

  if (error && !data) return <main className="flex min-h-dvh items-center justify-center bg-background"><EmptyState icon={UtensilsCrossed} title="This kiosk is switched off">Open a new link from Online orders, Kiosk.</EmptyState></main>;
  if (!data) return <main className="min-h-dvh bg-sidebar" aria-busy="true" />;

  if (placed) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center bg-brand-700 p-8 text-center text-white" aria-live="polite">
        <p className="text-2xl">Your number</p>
        <p className="font-heading text-[clamp(7rem,26vw,18rem)] leading-none font-semibold text-marigold-300 tabular-nums">{Number(placed.orderNumber.split("-").pop())}</p>
        <p className="mt-6 max-w-md text-xl">Pay {money(placed.total)} at the counter{placed.upiVpa ? ", or scan to pay now" : ""}. We will call your number.</p>
        {placed.upiVpa && <span className="mt-6 rounded-2xl bg-white p-4"><QRCodeSVG size={190} value={upiLink({ vpa: placed.upiVpa, name: data.restaurantName, amount: placed.total, note: `Order ${placed.orderNumber}` })} /></span>}
        <Button size="lg" className="mt-8 h-14 bg-white px-10 text-lg text-brand-800 hover:bg-white/90" onClick={reset}>Done</Button>
      </main>
    );
  }
  if (eatIn === null) {
    return (
      <main className="relative isolate flex min-h-dvh flex-col justify-between bg-sidebar p-[clamp(2rem,6vw,6rem)] text-white">
        <Photo name="places/spices" eager className="absolute inset-0 -z-20 size-full" />
        <div className="absolute inset-0 -z-10 bg-black/60" />
        <p className="font-heading text-2xl font-semibold">{data.restaurantName}<span className="block text-base font-normal text-white/90">{data.branchName}</span></p>
        <h1 className="my-10 font-heading text-[clamp(3rem,9vw,8rem)] leading-[0.95] font-semibold tracking-tight">Hungry?<br />Order here.</h1>
        <div className="grid gap-4 sm:grid-cols-2">
          {[{ value: true, label: "Eat here", icon: UtensilsCrossed }, { value: false, label: "Take away", icon: ShoppingBag }].map(({ value, label, icon: Icon }) => (
            <button key={label} type="button" onClick={() => setEatIn(value)} className={cn("flex items-center justify-between rounded-3xl p-8 font-heading text-3xl font-semibold outline-none focus-visible:ring-4 focus-visible:ring-white", value ? "bg-marigold-400 text-[#1c1203]" : "bg-sidebar-accent text-white")}>
              {label} <Icon className="size-10" strokeWidth={1.6} />
            </button>
          ))}
        </div>
      </main>
    );
  }
  return <Ordering token={token} kiosk={data} cart={cart} eatIn={eatIn} onLeave={reset} onPlaced={setPlaced} />;
}

function Ordering({ token, kiosk, cart, eatIn, onLeave, onPlaced }: { token: string; kiosk: Kiosk; cart: GuestCart; eatIn: boolean; onLeave: () => void; onPlaced: (placed: Placed) => void }) {
  const [category, setCategory] = useState(kiosk.categories[0]?.id);
  const [choosing, setChoosing] = useState<GuestDish | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [guestName, setGuestName] = useState("");
  const current = kiosk.categories.find((c) => c.id === category) ?? kiosk.categories[0];
  const place = useMutation({
    mutationFn: () => api.post<Placed>(`/public/kiosk/${token}/orders`, { guestName, eatIn, items: cart.items }),
    onSuccess: onPlaced,
    onError: (error) => toast.error(error instanceof Error ? error.message : "That did not go through. Please ask at the counter."),
  });
  return (
    <main className="flex h-dvh flex-col bg-background">
      <header className="flex items-center justify-between bg-sidebar px-6 py-4 text-white">
        <p className="font-heading text-xl font-semibold">{kiosk.restaurantName}</p>
        <Button variant="ghost" size="lg" className="text-white hover:bg-white/10 hover:text-white" onClick={onLeave}>Start again</Button>
      </header>
      <div className="flex min-h-0 flex-1 max-sm:flex-col">
        <nav aria-label="Menu sections" className="scroll-slim flex shrink-0 gap-1 overflow-auto border-r bg-card p-3 max-sm:border-b sm:w-52 sm:flex-col">
          {kiosk.categories.map((c) => (
            <button key={c.id} type="button" aria-current={c.id === current?.id} onClick={() => setCategory(c.id)} className={cn("min-h-14 shrink-0 rounded-xl px-4 text-left text-lg font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring", c.id === current?.id ? "bg-primary text-primary-foreground" : "hover:bg-muted")}>{c.name}</button>
          ))}
        </nav>
        <ul className="scroll-slim grid min-h-0 flex-1 auto-rows-max grid-cols-2 content-start gap-4 overflow-y-auto p-4 md:grid-cols-3 xl:grid-cols-4">
          {current?.items.map((dish) => {
            const quantity = cart.quantityOf(dish);
            return (
              <li key={dish.id}>
                <button type="button" onClick={() => (dish.modifierGroups.length ? setChoosing(dish) : cart.add(dish))} className={cn("relative flex h-full min-h-40 w-full flex-col overflow-hidden rounded-2xl bg-card text-left shadow-card ring-1 outline-none focus-visible:ring-3 focus-visible:ring-ring active:scale-[0.98]", quantity ? "ring-2 ring-primary" : "ring-border")}>
                  <DishImage name={dish.name} category={current.name} imageUrl={dish.imageUrl} className="h-40 w-full" />
                  <span className="flex flex-1 flex-col justify-between gap-3 p-4">
                    <span className="flex items-start gap-2 text-lg leading-snug font-medium"><DietaryBadge isVeg={dish.isVeg} className="mt-1" /> {dish.name}</span>
                    <span className="font-heading text-xl font-semibold tabular-nums">{money(Number(dish.price))}</span>
                  </span>
                  {quantity > 0 && <span className="absolute right-3 bottom-3 flex size-10 items-center justify-center rounded-full bg-primary text-lg font-semibold text-primary-foreground tabular-nums">{quantity}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <footer className="border-t bg-card p-4">
        <Button className="h-16 w-full justify-between rounded-2xl px-8 text-xl" disabled={cart.count === 0} onClick={() => setReviewing(true)}>
          <span>{cart.count === 0 ? "Tap a dish to add it" : `${cart.count} in your order`}</span>
          {cart.count > 0 && <span>Review and order, {money(cart.total)}</span>}
        </Button>
      </footer>
      <Sheet open={reviewing} onOpenChange={setReviewing}>
        <SheetContent side="bottom" className="mx-auto max-w-2xl gap-0 rounded-t-3xl text-lg data-[side=bottom]:max-h-[90dvh]">
          <SheetHeader><SheetTitle className="font-heading text-2xl">{eatIn ? "Eating here" : "Taking away"}</SheetTitle></SheetHeader>
          <div className="scroll-slim min-h-0 flex-1 overflow-y-auto px-4">
            <CartLines cart={cart} />
            <Input aria-label="Your name" placeholder="Your name (optional)" maxLength={60} className="my-3 h-14 text-lg" value={guestName} onChange={(e) => setGuestName(e.target.value)} />
          </div>
          <div className="p-4"><Button className="h-16 w-full rounded-2xl text-xl" disabled={place.isPending || cart.count === 0} onClick={() => place.mutate()}>{place.isPending ? "Sending…" : `Place order, ${money(cart.total)}`}</Button></div>
        </SheetContent>
      </Sheet>
      <ModifierPickerDialog item={choosing} open={!!choosing} onOpenChange={(open) => !open && setChoosing(null)} onConfirm={(ids, label) => choosing && cart.add(choosing, ids, label)} />
    </main>
  );
}
