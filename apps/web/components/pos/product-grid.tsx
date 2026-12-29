"use client";

import { Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Segmented } from "@/components/kit/form";
import { DishImage } from "@/components/guest/dish-image";
import { DietaryBadge } from "@/components/pos/dietary-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useCategories, useMenuItems, type MenuItem } from "@/hooks/use-menu";
import { money } from "@/lib/format";
import { cn } from "@/lib/utils";

type Diet = "ALL" | "VEG" | "NON_VEG";

/** One tap adds a dish. The count on the tile says how many are already in the cart. */
export function ProductGrid({
  branchId,
  onSelect,
  quantities,
}: {
  branchId: string | null;
  onSelect: (item: MenuItem) => void;
  quantities: Map<string, number>;
}) {
  const { data: categories } = useCategories(branchId);
  // The whole menu is loaded once and filtered here, so switching category at the counter is instant.
  const { data: items } = useMenuItems(branchId);
  const [category, setCategory] = useState("ALL");
  const [search, setSearch] = useState("");
  const [diet, setDiet] = useState<Diet>("ALL");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(target.tagName)) {
        event.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const visible = useMemo(() => {
    const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return (items ?? []).filter(
      (item) =>
        item.isActive &&
        // A search looks through the whole menu, whichever category is open.
        (words.length ? words.every((w) => item.name.toLowerCase().includes(w)) : category === "ALL" || item.categoryId === category) &&
        (diet === "ALL" || item.isVeg === (diet === "VEG")),
    );
  }, [items, search, category, diet]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex flex-wrap items-center gap-2 p-3 pb-2 sm:p-4 sm:pb-2">
        <div className="relative min-w-48 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            ref={input}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && visible.length > 0) {
                onSelect(visible[0]);
                setSearch("");
              }
              if (e.key === "Escape") setSearch("");
            }}
            placeholder="Find a dish, press Enter to add"
            aria-label="Find a dish"
            className="h-10 w-full rounded-lg bg-muted pr-9 pl-9 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
          />
          {search && (
            <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground hover:text-foreground">
              <X className="size-4" />
            </button>
          )}
        </div>
        <Segmented
          label="Diet"
          value={diet}
          onChange={setDiet}
          options={[
            { value: "ALL", label: "All" },
            { value: "VEG", label: "Veg" },
            { value: "NON_VEG", label: "Non-veg" },
          ]}
        />
      </div>
      <div className="scroll-slim flex shrink-0 gap-1.5 overflow-x-auto px-3 pb-3 sm:px-4" role="tablist" aria-label="Menu categories">
        {[{ id: "ALL", name: "Everything" }, ...(categories ?? [])].map((c) => (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={category === c.id && !search}
            onClick={() => {
              setCategory(c.id);
              setSearch("");
            }}
            className={cn(
              "h-9 shrink-0 rounded-lg px-3.5 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
              category === c.id && !search ? "bg-foreground text-background" : "bg-muted text-muted-foreground hover:text-foreground",
            )}
          >
            {c.name}
          </button>
        ))}
      </div>
      <div className="scroll-slim min-h-0 flex-1 overflow-y-auto px-3 pb-24 sm:px-4 lg:pb-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))]">
          {!items && Array.from({ length: 12 }, (_, i) => <Skeleton key={i} className="h-40 rounded-xl" />)}
          {visible.map((item) => {
            const quantity = quantities.get(item.id) ?? 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item)}
                className={cn(
                  "relative flex min-h-24 flex-col items-start justify-between gap-2 overflow-hidden rounded-xl border p-3 text-left outline-none transition-colors hover:border-primary/60 focus-visible:ring-2 focus-visible:ring-ring active:bg-accent",
                  quantity > 0 ? "border-primary bg-accent/60" : "bg-card",
                )}
              >
                <DishImage name={item.name} category={categories?.find((c) => c.id === item.categoryId)?.name} imageUrl={item.imageUrl} className="-mx-3 -mt-3 h-20 w-[calc(100%+1.5rem)] max-w-none" />
                <span className="flex w-full items-start gap-2 text-sm leading-snug font-medium">
                  <DietaryBadge isVeg={item.isVeg} size="sm" className="mt-0.5" />
                  <span className="min-w-0 break-words">{item.name}</span>
                </span>
                <span className="text-sm text-muted-foreground">
                  <span className="font-semibold text-foreground tabular-nums">{money(Number(item.price))}</span>
                  {item.modifierGroups.length > 0 && ", options"}
                  {item.isCombo && ", combo"}
                </span>
                {quantity > 0 && (
                  <span className="absolute top-2 right-2 flex size-6 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground shadow-md tabular-nums">
                    {quantity}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {items && visible.length === 0 && (
          <p className="py-16 text-center text-sm text-muted-foreground">
            {search ? `Nothing on the menu matches “${search}”.` : "No dishes here yet."}
          </p>
        )}
      </div>
    </div>
  );
}
