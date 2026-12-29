"use client";

import { BRAND } from "@/lib/brand";
import { MapPin, Phone, Search, Star, UtensilsCrossed, X } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { MadeBy } from "@/components/kit/made-by";
import { Photo } from "@/components/kit/photo";
import { DietaryBadge } from "@/components/pos/dietary-badge";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { money } from "@/lib/format";
import type { CheckedInGuest, GuestDish, GuestMenu } from "@/lib/guest-menu";
import { cn } from "@/lib/utils";
import { isPosterDish } from "@/lib/dish-photos";
import { DishImage } from "./dish-image";
import { AddControl, DishRow, DishSheet } from "./dish-row";
import { OfferRail } from "./offer-banner";
import type { GuestCart } from "./use-guest-cart";

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

/** The whole menu a guest gets after scanning: the restaurant's cover, offers, favourites and dishes. */
export function MenuApp({
  menu,
  cart,
  guest,
  onGuest,
  onReview,
}: {
  menu: GuestMenu;
  cart: GuestCart;
  guest: CheckedInGuest | null;
  onGuest: () => void;
  onReview?: () => void;
}) {
  const [search, setSearch] = useState("");
  const [vegOnly, setVegOnly] = useState(false);
  const [open, setOpen] = useState<{ dish: GuestDish; category: string } | null>(null);
  const [index, setIndex] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const word = search.trim().toLowerCase();
  const canOrder = menu.orderingEnabled;

  const categories = useMemo(
    () =>
      menu.categories
        .map((c) => ({ ...c, items: c.items.filter((i) => (!vegOnly || i.isVeg) && (!word || `${i.name} ${i.description ?? ""} ${c.name}`.toLowerCase().includes(word))) }))
        .filter((c) => c.items.length > 0),
    [menu.categories, vegOnly, word],
  );
  const popular = useMemo(() => {
    const all = new Map(menu.categories.flatMap((c) => c.items.map((dish) => [dish.id, { dish, category: c.name }] as const)));
    return (menu.popularIds ?? []).map((id) => all.get(id)).filter((d) => d !== undefined);
  }, [menu]);
  // A favourite says something only while most dishes are not one.
  const best = new Set(popular.slice(0, 6).map((p) => p.dish.id));
  const favourites = popular.filter((p) => !vegOnly || p.dish.isVeg).slice(0, 8);
  // Plates look better on a poster than bread does.
  const posters = favourites.filter((f) => isPosterDish(f.dish.name, f.category)).map((f) => f.dish);
  const sampled = menu.categories.some((c) => c.items.some((i) => !i.imageUrl));
  const jump = (id: string) => {
    setIndex(false);
    // After the sheet has let go of the page.
    setTimeout(() => document.getElementById(`section-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  };

  return (
    <div className="mx-auto min-h-dvh w-full max-w-xl min-w-0 bg-background sm:border-x">
      <header className="relative isolate overflow-hidden bg-hero px-4 pt-[calc(env(safe-area-inset-top)+1.1rem)] pb-16 text-white">
        <Photo name="places/spices" eager sizes="36rem" className="absolute inset-0 -z-20 size-full" />
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-hero from-25% via-hero/85 to-hero/45" />
        <div className="flex items-center gap-3">
          <span className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white font-heading text-xl font-bold text-hero shadow-lg">
            {/* eslint-disable-next-line @next/next/no-img-element -- any host the restaurant uses */}
            {menu.logoUrl ? <img src={menu.logoUrl} alt="" className="size-full object-contain p-1" /> : initials(menu.restaurantName)}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="font-heading text-[1.45rem] leading-tight font-semibold tracking-tight">{menu.restaurantName}</h1>
            <p className="truncate text-sm text-white/85">{menu.branchName}</p>
          </div>
          <button type="button" onClick={onGuest} aria-label={guest ? `Your details, ${guest.customer.name}` : "Tell us your name"} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white/15 font-semibold outline-none focus-visible:ring-2 focus-visible:ring-white">
            {guest ? guest.customer.name.charAt(0).toUpperCase() : "Hi"}
          </button>
        </div>
        <div className="mt-5 flex items-end justify-between gap-3">
          <div>
            <p className="text-sm text-white/85">{guest ? `Good to see you, ${guest.customer.name.split(" ")[0]}` : "Welcome"}</p>
            <p className="font-heading text-lg font-semibold">What would you like to eat?</p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <span className="rounded-full bg-sidebar-primary px-3 py-1 text-sm font-bold text-sidebar-primary-foreground">{menu.tableName}</span>
            {!!guest?.customer.loyaltyPoints && <span className="flex items-center gap-1 text-xs text-white/85"><Star className="size-3 fill-current" /> {guest.customer.loyaltyPoints} points</span>}
          </div>
        </div>
      </header>

      <div className="sticky top-0 z-20 -mt-10 rounded-t-3xl bg-background px-4 pt-4 pb-3">
        <div className="flex items-center gap-3">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-primary" />
            <input
              ref={searchRef}
              type="search"
              enterKeyHint="search"
              aria-label="Search the menu"
              placeholder="Search for a dish"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-12 w-full rounded-2xl border bg-card pr-10 pl-12 text-base shadow-card outline-none placeholder:text-muted-foreground focus-visible:border-primary [&::-webkit-search-cancel-button]:hidden"
            />
            {search && <button type="button" aria-label="Clear the search" onClick={() => { setSearch(""); searchRef.current?.focus(); }} className="absolute top-1/2 right-1 flex size-10 min-w-0 -translate-y-1/2 items-center justify-center text-muted-foreground"><X className="size-4" /></button>}
          </div>
          <button type="button" role="switch" aria-checked={vegOnly} onClick={() => setVegOnly(!vegOnly)} className="flex shrink-0 flex-col items-center gap-1 rounded-lg text-[0.7rem] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">
            Veg only
            <span className={cn("flex h-5 w-9 items-center rounded-full p-0.5 transition-colors", vegOnly ? "bg-[#15803d]" : "bg-input")}>
              <span className={cn("size-4 rounded-full bg-white shadow transition-transform", vegOnly && "translate-x-4")} />
            </span>
          </button>
        </div>
      </div>

      <main className={cn(canOrder ? "pb-44" : "pb-24")}>
        {!word && (
          <>
            <OfferRail offers={menu.activeOffers ?? []} dishes={posters} className="pt-1 pb-2" />
            <nav aria-label="Menu sections" className="pt-4">
              <h2 className="px-4 font-heading text-lg font-semibold tracking-tight">Browse the menu</h2>
              <ul className="no-scrollbar mt-3 flex gap-4 overflow-x-auto px-4">
                {categories.map((c) => (
                  <li key={c.id}>
                    <button type="button" onClick={() => jump(c.id)} className="flex w-19 flex-col items-center gap-2 rounded-xl text-center text-xs leading-tight font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <DishImage name={c.items[0].name} category={c.name} imageUrl={c.items[0].imageUrl} className="size-18 rounded-full border-3 border-card shadow-card" />
                      {c.name}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
            {favourites.length > 2 && (
              <section className="pt-7">
                <h2 className="px-4 font-heading text-lg font-semibold tracking-tight">Ordered most this month</h2>
                <ul className="no-scrollbar mt-3 flex snap-x gap-3 overflow-x-auto scroll-px-4 px-4 pb-4">
                  {favourites.map(({ dish, category }) => (
                    <li key={dish.id} className="flex w-42 shrink-0 snap-start flex-col overflow-hidden rounded-2xl border bg-card shadow-card">
                      <button type="button" onClick={() => setOpen({ dish, category })} className="flex flex-1 flex-col text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
                        <DishImage name={dish.name} category={category} imageUrl={dish.imageUrl} className="h-30 w-full" />
                        <span className="flex flex-1 items-start gap-1.5 px-3 pt-3 text-sm leading-snug font-semibold"><DietaryBadge isVeg={dish.isVeg} size="sm" className="mt-0.5" /> <span className="line-clamp-2">{dish.name}</span></span>
                      </button>
                      <div className="flex items-center justify-between gap-1 p-3 pt-2">
                        <span className="text-sm font-semibold tabular-nums">{money(Number(dish.price))}</span>
                        {canOrder && <AddControl dish={dish} cart={cart} onChoose={() => setOpen({ dish, category })} className="h-9 w-22" />}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}

        {categories.map((category) => (
          <section key={category.id} id={`section-${category.id}`} className="scroll-mt-20 border-t-8 border-muted px-4 pt-6">
            <h2 className="font-heading text-xl font-semibold tracking-tight">{category.name} <span className="font-sans text-sm font-normal text-muted-foreground">({category.items.length})</span></h2>
            <ul className="divide-y divide-dashed">
              {category.items.map((dish) => (
                <DishRow key={dish.id} dish={dish} category={category.name} cart={cart} canOrder={canOrder} popular={best.has(dish.id)} onOpen={() => setOpen({ dish, category: category.name })} />
              ))}
            </ul>
          </section>
        ))}
        {categories.length === 0 && (
          <div className="flex flex-col items-center px-8 py-20 text-center">
            <DishImage name="salad" className="size-28 rounded-full" />
            <p className="mt-5 font-heading text-lg font-semibold">No dish like that here</p>
            <p className="mt-1 text-sm text-muted-foreground">{vegOnly ? "Try another word, or turn off “Veg only”." : "Try another word, or ask our team."}</p>
          </div>
        )}

        <footer className="mt-8 border-t-8 border-muted px-4 pt-7 text-sm text-muted-foreground">
          <p className="font-heading text-2xl font-semibold tracking-tight text-foreground">{menu.restaurantName}</p>
          {menu.branchAddress && <p className="mt-3 flex gap-2"><MapPin className="mt-0.5 size-4 shrink-0" /> {menu.branchAddress}</p>}
          {menu.branchPhone && <a href={`tel:${menu.branchPhone}`} className="mt-2 flex items-center gap-2 hover:text-foreground"><Phone className="size-4 shrink-0" /> {menu.branchPhone}</a>}
          {onReview && <button type="button" onClick={onReview} className="mt-4 flex h-11 items-center gap-2 rounded-xl border bg-card px-4 font-semibold text-foreground"><Star className="size-4 fill-marigold-400 text-marigold-400" /> Rate your visit</button>}
          {sampled && <p className="mt-6 text-xs">Some photos show the kind of dish. Yours may look different.</p>}
          <p className={cn("text-xs", sampled ? "mt-1.5" : "mt-6")}>Prices include GST. Menu by {BRAND}.</p>
          <p className="mt-1.5 text-xs"><MadeBy /></p>
        </footer>
      </main>

      {categories.length > 2 && !index && (
        <button
          type="button"
          onClick={() => setIndex(true)}
          className={cn("fixed left-1/2 z-20 flex h-11 -translate-x-1/2 items-center gap-2 rounded-full bg-[#1b1d1c] px-5 text-sm font-semibold text-white shadow-xl outline-none transition-[bottom] focus-visible:ring-2 focus-visible:ring-ring", !canOrder ? "bottom-6" : cart.count > 0 ? "bottom-[calc(env(safe-area-inset-bottom)+9.2rem)]" : "bottom-[calc(env(safe-area-inset-bottom)+5rem)]")}
        >
          <UtensilsCrossed className="size-4" /> Menu
        </button>
      )}
      <Sheet open={index} onOpenChange={setIndex}>
        <SheetContent side="bottom" className="mx-auto max-w-xl gap-0 rounded-t-3xl p-0 data-[side=bottom]:max-h-[70dvh]">
          <SheetTitle className="px-5 pt-5 pb-2">Go to</SheetTitle>
          <ul className="scroll-slim overflow-y-auto px-3 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
            {categories.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => jump(c.id)} className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left text-base font-medium outline-none hover:bg-muted focus-visible:bg-muted">
                  <DishImage name={c.items[0].name} category={c.name} imageUrl={c.items[0].imageUrl} className="size-11 rounded-full" />
                  <span className="flex-1">{c.name}</span>
                  <span className="pr-1 text-sm text-muted-foreground tabular-nums">{c.items.length}</span>
                </button>
              </li>
            ))}
          </ul>
        </SheetContent>
      </Sheet>
      <DishSheet dish={open?.dish ?? null} category={open?.category ?? ""} cart={cart} canOrder={canOrder} onClose={() => setOpen(null)} />
    </div>
  );
}
