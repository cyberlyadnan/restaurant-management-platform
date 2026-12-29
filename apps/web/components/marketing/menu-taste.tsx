"use client";

import { Minus, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { DishImage } from "@/components/guest/dish-image";
import { DietaryBadge } from "@/components/pos/dietary-badge";
import { buttonVariants } from "@/components/ui/button";
import { money } from "@/lib/format";
import { cn } from "@/lib/utils";

const DISHES = [
  { name: "Paneer Tikka", price: 280, veg: true },
  { name: "Margherita Pizza", price: 349, veg: true },
  { name: "Chicken Dum Biryani", price: 380, veg: false },
  { name: "Masala Dosa", price: 160, veg: true },
  { name: "Butter Chicken", price: 480, veg: false },
  { name: "Gulab Jamun", price: 120, veg: true },
  { name: "Paneer Burger", price: 190, veg: true },
  { name: "Virgin Mojito", price: 170, veg: true },
];

/** The guest's side of the menu, to try: add dishes and watch the order build. */
export function MenuTaste() {
  const [order, setOrder] = useState<Record<string, number>>({ "Paneer Tikka": 1 });
  const change = (name: string, by: number) => setOrder((now) => ({ ...now, [name]: Math.max(0, (now[name] ?? 0) + by) }));
  const count = Object.values(order).reduce((a, b) => a + b, 0);
  const total = DISHES.reduce((sum, d) => sum + d.price * (order[d.name] ?? 0), 0);
  const step = "flex size-9 items-center justify-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring";
  return (
    <section className="bg-muted">
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
        <div className="grid items-end gap-x-10 gap-y-4 lg:grid-cols-[1.2fr_1fr]">
          <h2 className="font-heading text-4xl font-semibold tracking-[-0.025em] sm:text-5xl">Guests see the food, then order it</h2>
          <p className="text-lg leading-relaxed text-muted-foreground">Type a dish and a photo is already there. Put your own in its place whenever you like. Go on, order something.</p>
        </div>
        <ul className="mt-10 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {DISHES.map((dish) => {
            const quantity = order[dish.name] ?? 0;
            return (
              <li key={dish.name} className={cn("flex flex-col overflow-hidden rounded-3xl bg-card shadow-card ring-1 transition-shadow", quantity ? "ring-2 ring-primary" : "ring-border")}>
                <DishImage name={dish.name} className="aspect-4/3 w-full" />
                <div className="flex flex-1 flex-col p-3.5 sm:p-4">
                  <p className="flex flex-1 items-start gap-2 leading-snug font-semibold"><DietaryBadge isVeg={dish.veg} size="sm" className="mt-1" /> {dish.name}</p>
                  <div className="mt-3 flex h-9 items-center justify-between gap-2">
                    <span className="font-medium tabular-nums">{money(dish.price)}</span>
                    {quantity ? (
                      <span role="group" aria-label={`Quantity of ${dish.name}`} className="flex items-center rounded-lg bg-primary font-semibold text-primary-foreground tabular-nums">
                        <button type="button" aria-label={`One less ${dish.name}`} onClick={() => change(dish.name, -1)} className={step}><Minus className="size-4" /></button>
                        <span className="min-w-4 text-center">{quantity}</span>
                        <button type="button" aria-label={`One more ${dish.name}`} onClick={() => change(dish.name, 1)} className={step}><Plus className="size-4" /></button>
                      </span>
                    ) : (
                      <button type="button" aria-label={`Add ${dish.name}`} onClick={() => change(dish.name, 1)} className="flex h-9 items-center gap-1 rounded-lg px-3.5 text-sm font-semibold text-primary ring-1 ring-primary/40 outline-none ring-inset hover:bg-accent focus-visible:ring-2">Add <Plus className="size-4" /></button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-sidebar px-5 py-5 text-white sm:px-8">
          <p aria-live="polite" className="font-heading text-xl font-semibold tabular-nums sm:text-2xl">{count ? `${count} ${count === 1 ? "dish" : "dishes"} for table 4, ${money(total)}` : "Table 4 is still deciding"}</p>
          <Link href="/register" className={cn(buttonVariants({ size: "lg" }), "h-12 bg-sidebar-primary px-6 text-base text-sidebar-primary-foreground hover:opacity-90")}>Put your menu here</Link>
        </div>
      </div>
    </section>
  );
}
