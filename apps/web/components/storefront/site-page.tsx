"use client";

import { BRAND } from "@/lib/brand";
import { MadeBy } from "@/components/kit/made-by";
import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { MenuBrowser } from "@/components/guest/menu-browser";
import { useGuestCart } from "@/components/guest/use-guest-cart";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { money } from "@/lib/format";
import { cn } from "@/lib/utils";
import { BookingDialog } from "./booking-dialog";
import { lastOrderKey, type Site } from "./site";
import { SiteCheckout } from "./site-checkout";
import { SiteHero } from "./site-hero";
import { PageTheme } from "./theme";

const never = () => () => undefined;

export function SitePage({ site }: { site: Site }) {
  const cart = useGuestCart();
  const [booking, setBooking] = useState(false);
  const [open, setOpen] = useState(false);
  const lastOrder = useSyncExternalStore(never, () => localStorage.getItem(lastOrderKey(site.slug)), () => null);
  const orders = site.acceptsPickup || site.acceptsDelivery;
  const onInk = "h-12 px-6 text-base";

  return (
    <div className="min-h-dvh bg-background pb-24 text-foreground lg:pb-0">
      <PageTheme theme={site.theme} />
      <SiteHero site={site}>
        <a href="#menu" className={cn(buttonVariants({ size: "lg" }), onInk, "bg-sidebar-primary text-[#1c1203] hover:bg-sidebar-primary/85")}>{orders ? "Order now" : "See the menu"}</a>
        {site.acceptsBookings && <Button size="lg" variant="ghost" className={cn(onInk, "text-white ring-1 ring-white/25 hover:bg-white/10 hover:text-white")} onClick={() => setBooking(true)}>Book a table</Button>}
        {lastOrder && <Link href={`/track/${lastOrder}`} className={cn(buttonVariants({ size: "lg", variant: "ghost" }), onInk, "text-white hover:bg-white/10 hover:text-white")}>Your last order</Link>}
      </SiteHero>
      <main id="menu" className="mx-auto grid max-w-6xl scroll-mt-0 gap-10 px-5 sm:px-8 lg:grid-cols-[1fr_24rem]">
        <div className="min-w-0 pb-16"><MenuBrowser wide categories={site.categories} cart={cart} canOrder={orders} /></div>
        {orders && (
          <aside className="hidden lg:block">
            <div className="scroll-slim sticky top-6 my-6 max-h-[calc(100dvh-3rem)] overflow-y-auto rounded-2xl bg-card p-5 shadow-card ring-1 ring-border">
              <h2 className="font-heading text-lg font-semibold">Your order</h2>
              <SiteCheckout site={site} cart={cart} />
            </div>
          </aside>
        )}
      </main>
      <footer className="border-t px-5 py-8 text-center text-sm text-muted-foreground">
        {site.restaurantName}, {site.branchName}{site.address && `, ${site.address}`}
        <span className="mt-2 block text-xs">Website by {BRAND}. <MadeBy /></span>
      </footer>
      {orders && cart.count > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-card p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
          <Button size="lg" className="h-12 w-full justify-between px-5 text-base" onClick={() => setOpen(true)}>
            <span className="flex items-center gap-2"><ShoppingBag className="size-5" /> {cart.count} {cart.count === 1 ? "dish" : "dishes"}</span>
            <span>Review, {money(cart.total)}</span>
          </Button>
        </div>
      )}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="gap-0 rounded-t-2xl data-[side=bottom]:max-h-[92dvh]">
          <SheetHeader><SheetTitle className="font-heading text-xl">Your order</SheetTitle></SheetHeader>
          <div className="scroll-slim min-h-0 flex-1 overflow-y-auto px-4 pb-6"><SiteCheckout site={site} cart={cart} /></div>
        </SheetContent>
      </Sheet>
      {booking && <BookingDialog site={site} onClose={() => setBooking(false)} />}
    </div>
  );
}
