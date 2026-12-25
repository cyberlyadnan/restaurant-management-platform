"use client";

import { BookOpen, Layers, MoreHorizontal, Pencil, Plus, Search, SlidersHorizontal, Trash2, UtensilsCrossed } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Segmented } from "@/components/kit/form";
import { EmptyState, PageHeader, Panel, Pill } from "@/components/kit/page";
import { AddCategoryDialog } from "@/components/menu/add-category-dialog";
import { AddonsDialog } from "@/components/menu/addons-dialog";
import { ComboComponentsDialog } from "@/components/menu/combo-components-dialog";
import { ItemDialog } from "@/components/menu/item-dialog";
import { DietaryBadge } from "@/components/pos/dietary-badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { RecipeDialog } from "@/editions/slots/professional";
import { useBranch } from "@/hooks/use-branch";
import { useEntitlements } from "@/hooks/use-entitlements";
import { useCategories, useDeleteMenuItem, useMenuItems, useUpdateMenuItem, type MenuItem } from "@/hooks/use-menu";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";

export default function MenuPage() {
  const { branchId } = useBranch();
  const { has } = useEntitlements();
  const { data: categories = [] } = useCategories(branchId);
  const { data: items } = useMenuItems(branchId);
  const update = useUpdateMenuItem(branchId);
  const remove = useDeleteMenuItem(branchId);
  const [categoryId, setCategoryId] = useState("");
  const [search, setSearch] = useState("");
  const [show, setShow] = useState<"ALL" | "OFF">("ALL");
  const [editing, setEditing] = useState<MenuItem | "new" | null>(null);
  const [combo, setCombo] = useState<MenuItem | null>(null);
  const [recipe, setRecipe] = useState<MenuItem | null>(null);
  const [addons, setAddons] = useState(false);

  const word = search.trim().toLowerCase();
  const off = items?.filter((i) => !i.isActive).length ?? 0;
  const visible = items?.filter((i) => (!categoryId || i.categoryId === categoryId) && (show === "ALL" || !i.isActive) && (!word || i.name.toLowerCase().includes(word)));
  const tab = (active: boolean) => cn("flex shrink-0 items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium", active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground");

  return (
    <>
      <PageHeader title="Menu" description="Switch a dish off the moment it runs out. Billing and the QR menu follow at once.">
        <Button variant="outline" onClick={() => setAddons(true)}><SlidersHorizontal /> Add-ons</Button>
        <Button disabled={categories.length === 0} onClick={() => setEditing("new")}><Plus /> New dish</Button>
      </PageHeader>

      <div className="grid gap-5 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <div className="min-w-0">
          <nav aria-label="Categories" className="scroll-slim flex gap-1 overflow-x-auto lg:flex-col">
            <button type="button" onClick={() => setCategoryId("")} className={tab(!categoryId)}>Everything <span className="text-xs font-normal tabular-nums">{items?.length}</span></button>
            {categories.map((c) => (
              <button key={c.id} type="button" onClick={() => setCategoryId(c.id)} className={tab(categoryId === c.id)}>{c.name} <span className="text-xs font-normal tabular-nums">{c._count.items}</span></button>
            ))}
          </nav>
          <div className="mt-3"><AddCategoryDialog branchId={branchId} /></div>
        </div>

        <Panel flush bodyClassName="pt-0">
          <div className="flex flex-wrap items-center gap-3 border-b p-4">
            <div className="relative min-w-48 flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input type="search" aria-label="Find a dish" placeholder="Find a dish" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <Segmented label="Show" value={show} onChange={setShow} options={[{ value: "ALL", label: "All" }, { value: "OFF", label: `Switched off (${off})` }]} />
          </div>
          {!visible ? (
            <div className="space-y-3 p-5">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}</div>
          ) : visible.length === 0 ? (
            <EmptyState icon={UtensilsCrossed} title={items?.length ? "Nothing matches" : "Your menu is empty"}>{items?.length ? "Try another word or category." : "Add a category, then your first dish."}</EmptyState>
          ) : (
            <ul className="divide-y">
              {visible.map((item) => (
                <li key={item.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <button type="button" onClick={() => setEditing(item)} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element -- served by the backend
                      <img src={item.imageUrl} alt="" className="size-11 shrink-0 rounded-lg object-cover" />
                    ) : (
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-muted"><DietaryBadge isVeg={item.isVeg} size="sm" /></span>
                    )}
                    <span className={cn("min-w-0", !item.isActive && "text-muted-foreground")}>
                      <span className="flex items-center gap-2"><span className="truncate font-medium">{item.name}</span>{item.isCombo && <Pill>Combo</Pill>}</span>
                      <span className="block truncate text-sm text-muted-foreground">
                        {[item.category.name, item.station?.name, item.availableFrom && item.availableTo && `${item.availableFrom} to ${item.availableTo}`, item.modifierGroups.length > 0 && item.modifierGroups.map((g) => g.modifierGroup.name).join(", ")].filter(Boolean).join(", ")}
                      </span>
                    </span>
                  </button>
                  <span className="text-right text-sm tabular-nums"><span className="font-medium">{formatCurrency(item.price)}</span><span className="hidden text-xs text-muted-foreground sm:block">GST {Number(item.taxRatePercent)}%</span></span>
                  <Switch aria-label={`${item.name} available`} checked={item.isActive} onCheckedChange={(isActive) => update.mutate({ id: item.id, dto: { isActive } }, { onSuccess: () => toast.success(isActive ? `${item.name} is back on` : `${item.name} is off the menu`), onError: (error) => toast.error(error.message) })} />
                  <DropdownMenu>
                    <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={`More for ${item.name}`} />}><MoreHorizontal /></DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44">
                      <DropdownMenuItem onClick={() => setEditing(item)}><Pencil /> Edit</DropdownMenuItem>
                      {has("recipes") && <DropdownMenuItem onClick={() => setRecipe(item)}><BookOpen /> Recipe and cost</DropdownMenuItem>}
                      <DropdownMenuItem onClick={() => setCombo(item)}><Layers /> Make it a combo</DropdownMenuItem>
                      <DropdownMenuItem variant="destructive" onClick={() => confirm(`Delete ${item.name}?`) && remove.mutate(item.id, { onSuccess: () => toast.success(`${item.name} deleted`), onError: (error) => toast.error(error.message) })}><Trash2 /> Delete</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {editing && <ItemDialog key={editing === "new" ? "new" : editing.id} branchId={branchId} categories={categories} categoryId={categoryId} item={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
      {recipe && <RecipeDialog key={recipe.id} branchId={branchId} item={recipe} onClose={() => setRecipe(null)} />}
      <AddonsDialog branchId={branchId} open={addons} onOpenChange={setAddons} />
      <ComboComponentsDialog branchId={branchId} item={combo} allItems={items ?? []} open={!!combo} onOpenChange={(open) => !open && setCombo(null)} />
    </>
  );
}
