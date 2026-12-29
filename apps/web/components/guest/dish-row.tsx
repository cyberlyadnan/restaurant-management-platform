"use client";

import { Flame, Minus, Plus } from "lucide-react";
import { useState } from "react";
import { DietaryBadge } from "@/components/pos/dietary-badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { money } from "@/lib/format";
import type { GuestDish } from "@/lib/guest-menu";
import { cn } from "@/lib/utils";
import { DishImage } from "./dish-image";
import type { GuestCart } from "./use-guest-cart";

const CHILLIES: Record<string, number> = { MILD: 1, MEDIUM: 2, HOT: 3, EXTRA_HOT: 3 };

function Spice({ level }: { level: string }) {
  if (!CHILLIES[level]) return null;
  return (
    <span className="inline-flex shrink-0 text-destructive" role="img" aria-label={`${level.replace("_", " ").toLowerCase()} spice`}>
      {Array.from({ length: CHILLIES[level] }, (_, i) => <Flame key={i} className="size-3.5 fill-current" />)}
    </span>
  );
}

/** "Add" until it is in the basket, then a stepper of the same size. */
export function AddControl({ dish, cart, onChoose, className }: { dish: GuestDish; cart: GuestCart; onChoose: () => void; className?: string }) {
  const quantity = cart.quantityOf(dish);
  const choices = dish.modifierGroups.length > 0;
  const shell = "flex h-10 w-26 items-stretch overflow-hidden rounded-xl border border-primary/35 text-sm font-bold shadow-[0_6px_16px_-8px_rgb(0_0_0/0.35)]";
  if (quantity === 0) {
    return (
      <button type="button" aria-label={`Add ${dish.name}`} onClick={() => (choices ? onChoose() : cart.add(dish))} className={cn(shell, "items-center justify-center gap-1 bg-card text-primary outline-none transition-transform active:scale-95 focus-visible:ring-2 focus-visible:ring-ring", className)}>
        Add <Plus className="size-4" strokeWidth={2.6} />
      </button>
    );
  }
  const step = "flex w-9 items-center justify-center outline-none active:bg-black/10 focus-visible:bg-black/15";
  return (
    <div role="group" aria-label={`Quantity of ${dish.name}`} className={cn(shell, "border-primary bg-primary text-primary-foreground", className)}>
      <button type="button" className={cn(step, "min-w-0")} aria-label={`One less ${dish.name}`} onClick={() => cart.remove(dish)}><Minus className="size-4" strokeWidth={2.6} /></button>
      <span className="flex flex-1 items-center justify-center tabular-nums">{quantity}</span>
      <button type="button" className={cn(step, "min-w-0")} aria-label={`One more ${dish.name}`} onClick={() => (choices ? onChoose() : cart.add(dish))}><Plus className="size-4" strokeWidth={2.6} /></button>
    </div>
  );
}

export function DishRow({ dish, category, cart, canOrder, popular = false, onOpen }: { dish: GuestDish; category: string; cart: GuestCart; canOrder: boolean; popular?: boolean; onOpen: () => void }) {
  return (
    <li className="flex gap-4 py-5">
      <button type="button" onClick={onOpen} className="min-w-0 flex-1 self-start rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <span className="flex h-5 items-center gap-2">
          <DietaryBadge isVeg={dish.isVeg} size="sm" />
          <Spice level={dish.spiceLevel} />
          {popular && <span className="rounded-md bg-marigold-100 px-1.5 py-0.5 text-[0.7rem] font-semibold text-marigold-700">Bestseller</span>}
        </span>
        <span className="mt-1.5 block font-heading text-[1.05rem] leading-snug font-semibold">{dish.name}</span>
        <span className="mt-1 block font-semibold tabular-nums">{money(Number(dish.price))}</span>
        {dish.description && <span className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{dish.description}</span>}
      </button>
      <div className={cn("relative h-fit w-32 shrink-0", canOrder && "pb-5")}>
        <button type="button" onClick={onOpen} tabIndex={-1} aria-hidden className="block size-32 overflow-hidden rounded-2xl">
          <DishImage name={dish.name} category={category} imageUrl={dish.imageUrl} className="size-full" />
        </button>
        {canOrder && <AddControl dish={dish} cart={cart} onChoose={onOpen} className="absolute bottom-0 left-1/2 -translate-x-1/2" />}
        {canOrder && dish.modifierGroups.length > 0 && <p className="absolute top-full left-0 w-full pt-1 text-center text-[0.7rem] text-muted-foreground">You can customise</p>}
      </div>
    </li>
  );
}

/** Everything about one dish, with its choices, in a sheet from the foot of the screen. */
export function DishSheet({ dish, category, cart, canOrder, onClose }: { dish: GuestDish | null; category: string; cart: GuestCart; canOrder: boolean; onClose: () => void }) {
  return (
    <Sheet open={!!dish} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="bottom" className="mx-auto max-w-xl gap-0 overflow-hidden rounded-t-3xl border-0 p-0 data-[side=bottom]:max-h-[92dvh] data-[side=bottom]:border-0 [&_[data-slot=sheet-close]]:size-9 [&_[data-slot=sheet-close]]:rounded-full [&_[data-slot=sheet-close]]:bg-white [&_[data-slot=sheet-close]]:shadow-md">
        {dish && <DishBody key={dish.id} dish={dish} category={category} cart={cart} canOrder={canOrder} onClose={onClose} />}
      </SheetContent>
    </Sheet>
  );
}

function DishBody({ dish, category, cart, canOrder, onClose }: { dish: GuestDish; category: string; cart: GuestCart; canOrder: boolean; onClose: () => void }) {
  const groups = dish.modifierGroups.map((g) => g.modifierGroup);
  const [picked, setPicked] = useState<string[]>(() => groups.flatMap((g) => g.modifiers.filter((m) => m.isDefault).map((m) => m.id)));
  const [quantity, setQuantity] = useState(1);
  const chosen = groups.flatMap((g) => g.modifiers).filter((m) => picked.includes(m.id));
  const unit = chosen.reduce((sum, m) => sum + Number(m.priceAdjustment), Number(dish.price));
  const least = (g: (typeof groups)[number]) => (g.isRequired ? Math.max(1, g.minSelect) : g.minSelect);
  const missing = groups.find((g) => g.modifiers.filter((m) => picked.includes(m.id)).length < least(g));

  const toggle = (group: (typeof groups)[number], id: string) => {
    const inGroup = group.modifiers.map((m) => m.id);
    const now = picked.filter((p) => inGroup.includes(p));
    if (picked.includes(id)) setPicked(picked.filter((p) => p !== id));
    else if (group.maxSelect === 1) setPicked([...picked.filter((p) => !inGroup.includes(p)), id]);
    else if (now.length < group.maxSelect) setPicked([...picked, id]);
  };

  return (
    <>
      <div className="scroll-slim min-h-0 flex-1 overflow-y-auto">
        <DishImage name={dish.name} category={category} imageUrl={dish.imageUrl} className="h-56 w-full" />
        <div className="px-5 pt-5 pb-6">
          <div className="flex items-center gap-2"><DietaryBadge isVeg={dish.isVeg} /><Spice level={dish.spiceLevel} /></div>
          <SheetTitle className="mt-2 text-2xl leading-tight tracking-tight">{dish.name}</SheetTitle>
          <p className="mt-1 text-lg font-semibold tabular-nums">{money(Number(dish.price))}</p>
          <SheetDescription className={cn("mt-2 leading-relaxed", !dish.description && "sr-only")}>{dish.description ?? category}</SheetDescription>
          {(dish.calories || dish.allergens.length > 0) && (
            <p className="mt-3 text-sm text-muted-foreground">
              {[dish.calories && `${dish.calories} kcal`, dish.allergens.length > 0 && `Contains ${dish.allergens.join(", ").toLowerCase()}`].filter(Boolean).join(". ")}
            </p>
          )}
          {canOrder && groups.map((group) => (
            <fieldset key={group.id} className="mt-6">
              <legend className="flex w-full items-baseline justify-between">
                <span className="font-heading text-base font-semibold">{group.name}</span>
                <span className="text-xs text-muted-foreground">{least(group) > 0 ? "Required, " : ""}{group.maxSelect === 1 ? "pick one" : `pick up to ${group.maxSelect}`}</span>
              </legend>
              <div className="mt-2 divide-y overflow-hidden rounded-2xl border">
                {group.modifiers.map((m) => {
                  const on = picked.includes(m.id);
                  return (
                    <button key={m.id} type="button" role={group.maxSelect === 1 ? "radio" : "checkbox"} aria-checked={on} onClick={() => toggle(group, m.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left text-[0.95rem] outline-none focus-visible:bg-muted">
                      <span className="flex-1">{m.name}</span>
                      {Number(m.priceAdjustment) > 0 && <span className="text-muted-foreground tabular-nums">+{money(Number(m.priceAdjustment))}</span>}
                      <span className={cn("flex size-5 shrink-0 items-center justify-center border-2", group.maxSelect === 1 ? "rounded-full" : "rounded-md", on ? "border-primary" : "border-input")}>
                        {on && <span className={cn("size-2.5 bg-primary", group.maxSelect === 1 ? "rounded-full" : "rounded-[3px]")} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </div>
      </div>
      {canOrder && (
        <div className="flex items-center gap-3 border-t bg-card px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.9rem)]">
          <div role="group" aria-label="How many" className="flex h-12 items-center rounded-xl border border-primary/35 text-primary">
            <button type="button" aria-label="One less" disabled={quantity === 1} onClick={() => setQuantity(quantity - 1)} className="flex h-full w-11 items-center justify-center disabled:opacity-35"><Minus className="size-4" strokeWidth={2.6} /></button>
            <span className="w-6 text-center font-bold tabular-nums">{quantity}</span>
            <button type="button" aria-label="One more" onClick={() => setQuantity(quantity + 1)} className="flex h-full w-11 items-center justify-center"><Plus className="size-4" strokeWidth={2.6} /></button>
          </div>
          <Button
            className="h-12 flex-1 rounded-xl text-base font-semibold"
            disabled={!!missing}
            onClick={() => {
              cart.add(dish, chosen.map((m) => m.id), chosen.map((m) => m.name).join(", "), quantity);
              onClose();
            }}
          >
            {missing ? `Choose ${missing.name.toLowerCase()}` : `Add for ${money(unit * quantity)}`}
          </Button>
        </div>
      )}
    </>
  );
}
