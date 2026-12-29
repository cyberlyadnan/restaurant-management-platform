"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { Segmented } from "@/components/kit/form";
import { Skeleton } from "@/components/ui/skeleton";
import type { GuestDish, GuestMenu } from "@/lib/guest-menu";
import { cn } from "@/lib/utils";
import { DishRow, DishSheet } from "./dish-row";
import type { GuestCart } from "./use-guest-cart";

/** Search, sections and dishes, as guests see them on their own phone. */
export function MenuBrowser({
  categories: all,
  cart,
  canOrder,
  wide = false,
}: {
  categories: GuestMenu["categories"] | undefined;
  cart: GuestCart;
  canOrder: boolean;
  /** Fills its column instead of a centred phone-width one. */
  wide?: boolean;
}) {
  const [open, setOpen] = useState<{ dish: GuestDish; category: string } | null>(null);
  const [search, setSearch] = useState("");
  const [diet, setDiet] = useState<"ALL" | "VEG">("ALL");
  const word = search.trim().toLowerCase();
  const categories = (all ?? [])
    .map((c) => ({ ...c, items: c.items.filter((i) => (diet === "ALL" || i.isVeg) && (!word || i.name.toLowerCase().includes(word))) }))
    .filter((c) => c.items.length > 0);
  const width = wide ? "" : "mx-auto max-w-2xl px-4 sm:px-5";

  return (
    <>
      <div className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur">
        <div className={cn("pt-3", width)}>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <input type="search" aria-label="Search the menu" placeholder="Search the menu" value={search} onChange={(e) => setSearch(e.target.value)} className="h-11 w-full rounded-xl border bg-card pl-9 text-base outline-none placeholder:text-muted-foreground focus-visible:border-primary" />
            </div>
            <Segmented label="Diet" value={diet} onChange={setDiet} options={[{ value: "ALL", label: "All" }, { value: "VEG", label: "Veg" }]} />
          </div>
          <nav aria-label="Menu sections" className="scroll-slim -mx-1 flex gap-1 overflow-x-auto px-1 py-2">
            {categories.map((c) => (
              <a key={c.id} href={`#section-${c.id}`} className="shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground">{c.name}</a>
            ))}
          </nav>
        </div>
      </div>
      <div className={width}>
        {!all && Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="mt-4 h-28 rounded-2xl" />)}
        {categories.map((category) => (
          <section key={category.id} id={`section-${category.id}`} className="scroll-mt-28 pt-7">
            <h2 className="font-heading text-xl font-semibold tracking-tight">{category.name}</h2>
            <ul className="mt-1 divide-y">
              {category.items.map((dish) => (
                <DishRow key={dish.id} dish={dish} category={category.name} cart={cart} canOrder={canOrder} onOpen={() => setOpen({ dish, category: category.name })} />
              ))}
            </ul>
          </section>
        ))}
        {all && categories.length === 0 && <p className="py-20 text-center text-sm text-muted-foreground">Nothing on the menu matches that.</p>}
      </div>
      <DishSheet dish={open?.dish ?? null} category={open?.category ?? ""} cart={cart} canOrder={canOrder} onClose={() => setOpen(null)} />
    </>
  );
}
