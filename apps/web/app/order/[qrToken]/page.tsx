"use client";

import { useQuery } from "@tanstack/react-query";
import { Flame, Search, UtensilsCrossed } from "lucide-react";
import Image from "next/image";
import { use, useState } from "react";
import { Segmented } from "@/components/kit/form";
import { EmptyState } from "@/components/kit/page";
import { DietaryBadge } from "@/components/pos/dietary-badge";
import { ModifierPickerDialog } from "@/components/pos/modifier-picker-dialog";
import { Quantity } from "@/components/pos/quantity";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { GuestOrdering } from "@/editions/slots/professional";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import type { GuestCartLine, GuestDish, GuestMenu } from "@/lib/guest-menu";

const CHILLIES: Record<string, number> = { MILD: 1, MEDIUM: 2, HOT: 3, EXTRA_HOT: 3 };

export default function GuestMenuPage({ params }: { params: Promise<{ qrToken: string }> }) {
  const { qrToken } = use(params);
  const { data: menu, error } = useQuery({ queryKey: ["guest-menu", qrToken], queryFn: () => api.get<GuestMenu>(`/public/menu/${qrToken}`), retry: false });
  const [cart, setCart] = useState<GuestCartLine[]>([]);
  const [choosing, setChoosing] = useState<GuestDish | null>(null);
  const [search, setSearch] = useState("");
  const [diet, setDiet] = useState<"ALL" | "VEG">("ALL");

  if (error) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-background">
        <EmptyState icon={UtensilsCrossed} title="This code does not work any more">Ask someone on the team for the menu.</EmptyState>
      </main>
    );
  }

  const add = (dish: GuestDish, modifierIds: string[] = [], modifierLabel = "") => {
    const key = [dish.id, ...[...modifierIds].sort()].join("|");
    const extra = dish.modifierGroups.flatMap((g) => g.modifierGroup.modifiers).filter((m) => modifierIds.includes(m.id)).reduce((sum, m) => sum + Number(m.priceAdjustment), 0);
    setCart(
      cart.some((l) => l.key === key)
        ? cart.map((l) => (l.key === key ? { ...l, quantity: l.quantity + 1 } : l))
        : [...cart, { key, dish, quantity: 1, modifierIds, modifierLabel, unitPrice: Number(dish.price) + extra }],
    );
  };
  const remove = (dish: GuestDish) => {
    const line = cart.findLast((l) => l.dish.id === dish.id);
    if (line) setCart(cart.map((l) => (l === line ? { ...l, quantity: l.quantity - 1 } : l)).filter((l) => l.quantity > 0));
  };

  const word = search.trim().toLowerCase();
  const categories = (menu?.categories ?? [])
    .map((c) => ({ ...c, items: c.items.filter((i) => (diet === "ALL" || i.isVeg) && (!word || i.name.toLowerCase().includes(word))) }))
    .filter((c) => c.items.length > 0);

  return (
    <div className="min-h-dvh bg-background pb-36">
      <header className="bg-sidebar px-5 pt-8 pb-7 text-sidebar-foreground">
        <div className="mx-auto max-w-2xl">
          {menu ? (
            <>
              <h1 className="font-heading text-3xl font-semibold tracking-tight text-white">{menu.restaurantName}</h1>
              <p className="mt-1.5 text-sm">{menu.branchName}, <span className="font-medium text-sidebar-primary">{menu.tableName}</span></p>
            </>
          ) : (
            <><Skeleton className="h-9 w-56 bg-white/10" /><Skeleton className="mt-2 h-5 w-36 bg-white/10" /></>
          )}
        </div>
      </header>

      <div className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto max-w-2xl px-4 pt-3 sm:px-5">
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

      <main className="mx-auto max-w-2xl px-4 sm:px-5">
        {!menu && Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="mt-4 h-28 rounded-2xl" />)}
        {categories.map((category) => (
          <section key={category.id} id={`section-${category.id}`} className="scroll-mt-28 pt-7">
            <h2 className="font-heading text-xl font-semibold tracking-tight">{category.name}</h2>
            <ul className="mt-1 divide-y">
              {category.items.map((dish) => {
                const quantity = cart.filter((l) => l.dish.id === dish.id).reduce((sum, l) => sum + l.quantity, 0);
                return (
                  <li key={dish.id} className="flex gap-4 py-4">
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
                      {menu?.orderingEnabled &&
                        (quantity > 0 && dish.modifierGroups.length === 0 ? (
                          <Quantity label={dish.name} value={quantity} onChange={(delta) => (delta > 0 ? add(dish) : remove(dish))} />
                        ) : (
                          <Button variant="outline" className="w-full font-semibold text-primary" onClick={() => (dish.modifierGroups.length ? setChoosing(dish) : add(dish))}>
                            {quantity > 0 ? `Add another (${quantity})` : "Add"}
                          </Button>
                        ))}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        {menu && categories.length === 0 && <p className="py-20 text-center text-sm text-muted-foreground">Nothing on the menu matches that.</p>}
      </main>

      {menu?.orderingEnabled && <GuestOrdering qrToken={qrToken} menu={menu} cart={cart} onCartChange={setCart} />}
      <ModifierPickerDialog item={choosing} open={!!choosing} onOpenChange={(open) => !open && setChoosing(null)} onConfirm={(ids, label) => choosing && add(choosing, ids, label)} />
    </div>
  );
}
