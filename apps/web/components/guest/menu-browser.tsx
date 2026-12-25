"use client";

import { Flame, Search } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { Segmented } from "@/components/kit/form";
import { DietaryBadge } from "@/components/pos/dietary-badge";
import { ModifierPickerDialog } from "@/components/pos/modifier-picker-dialog";
import { Quantity } from "@/components/pos/quantity";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { money } from "@/lib/format";
import type { GuestDish, GuestMenu } from "@/lib/guest-menu";
import { cn } from "@/lib/utils";
import type { GuestCart } from "./use-guest-cart";

const CHILLIES: Record<string, number> = { MILD: 1, MEDIUM: 2, HOT: 3, EXTRA_HOT: 3 };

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
  const [choosing, setChoosing] = useState<GuestDish | null>(null);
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
              <input type="search" aria-label="Search the menu" placeholder="Search the menu" value={search} onChange={(e) => setSearch(e.target.value)} className="h-10 w-full rounded-lg bg-muted pl-9 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring" />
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
                <DishRow key={dish.id} dish={dish} cart={cart} canOrder={canOrder} onChoose={() => setChoosing(dish)} />
              ))}
            </ul>
          </section>
        ))}
        {all && categories.length === 0 && <p className="py-20 text-center text-sm text-muted-foreground">Nothing on the menu matches that.</p>}
      </div>
      <ModifierPickerDialog item={choosing} open={!!choosing} onOpenChange={(open) => !open && setChoosing(null)} onConfirm={(ids, label) => choosing && cart.add(choosing, ids, label)} />
    </>
  );
}

function DishRow({ dish, cart, canOrder, onChoose }: { dish: GuestDish; cart: GuestCart; canOrder: boolean; onChoose: () => void }) {
  const quantity = cart.quantityOf(dish);
  return (
    <li className="flex gap-4 py-4">
      <div className="min-w-0 flex-1">
        <p className="flex items-start gap-2">
          <DietaryBadge isVeg={dish.isVeg} size="sm" className="mt-1" />
          <span className="font-medium">{dish.name}</span>
          {CHILLIES[dish.spiceLevel] && (
            <span className="mt-0.5 flex shrink-0 text-destructive" role="img" aria-label={`${dish.spiceLevel.replace("_", " ").toLowerCase()} spice`}>
              {Array.from({ length: CHILLIES[dish.spiceLevel] }, (_, i) => <Flame key={i} className="size-4" />)}
            </span>
          )}
        </p>
        <p className="mt-0.5 font-semibold tabular-nums">{money(Number(dish.price))}</p>
        {dish.description && <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{dish.description}</p>}
        {(dish.calories || dish.allergens.length > 0) && (
          <p className="mt-1 text-xs text-muted-foreground">
            {[dish.calories && `${dish.calories} kcal`, dish.allergens.length > 0 && `Contains ${dish.allergens.join(", ").toLowerCase()}`].filter(Boolean).join(". ")}
          </p>
        )}
      </div>
      <div className="flex w-28 shrink-0 flex-col items-center justify-start gap-2">
        {dish.imageUrl && <Image src={dish.imageUrl} alt="" width={224} height={176} unoptimized className="h-22 w-28 rounded-xl object-cover" />}
        {canOrder &&
          (quantity > 0 && dish.modifierGroups.length === 0 ? (
            <Quantity label={dish.name} value={quantity} onChange={(delta) => (delta > 0 ? cart.add(dish) : cart.remove(dish))} />
          ) : (
            <Button variant="outline" className="w-full font-semibold text-primary" aria-label={`Add ${dish.name}`} onClick={() => (dish.modifierGroups.length ? onChoose() : cart.add(dish))}>
              {quantity > 0 ? `Add another (${quantity})` : "Add"}
            </Button>
          ))}
      </div>
    </li>
  );
}
