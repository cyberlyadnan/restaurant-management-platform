"use client";

import { DishImage } from "@/components/guest/dish-image";
import type { MenuItemDto } from "@nodedr-restaurant/types";
import { ImagePlus, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Field, NativeSelect } from "@/components/kit/form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCreateMenuItem, useModifierGroups, useStations, useUpdateMenuItem, useUploadItemImage, type MenuCategory, type MenuItem } from "@/hooks/use-menu";

const SPICE: { value: MenuItemDto["spiceLevel"]; label: string }[] = [
  { value: "NONE", label: "Not spicy" },
  { value: "MILD", label: "Mild" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HOT", label: "Hot" },
  { value: "EXTRA_HOT", label: "Extra hot" },
];
const DIET = [
  { key: "isVeg", label: "Vegetarian" },
  { key: "isVegan", label: "Vegan" },
  { key: "isJain", label: "Jain" },
] as const;

/** Add a dish, or edit one when `item` is given. Mount it with a key so each dish starts fresh. */
export function ItemDialog({ branchId, categories, item, categoryId, onClose }: {
  branchId: string | null;
  categories: MenuCategory[];
  item: MenuItem | null;
  /** Preselected for a new dish. */
  categoryId?: string;
  onClose: () => void;
}) {
  const { data: stations = [] } = useStations(branchId);
  const { data: groups = [] } = useModifierGroups(branchId);
  const create = useCreateMenuItem(branchId);
  const update = useUpdateMenuItem(branchId);
  const upload = useUploadItemImage();
  const [form, setForm] = useState({
    name: item?.name ?? "",
    description: item?.description ?? "",
    categoryId: item?.categoryId ?? categoryId ?? categories[0]?.id ?? "",
    stationId: item?.stationId ?? "",
    price: item ? String(Number(item.price)) : "",
    tax: item ? String(Number(item.taxRatePercent)) : "5",
    imageUrl: item?.imageUrl ?? "",
    isVeg: item?.isVeg ?? true,
    isVegan: item?.isVegan ?? false,
    isJain: item?.isJain ?? false,
    spiceLevel: item?.spiceLevel ?? ("NONE" as const),
    availableFrom: item?.availableFrom ?? "",
    availableTo: item?.availableTo ?? "",
    groups: item?.modifierGroups.map((g) => g.modifierGroup.id) ?? [],
  });
  const set = (patch: Partial<typeof form>) => setForm((current) => ({ ...current, ...patch }));
  const saving = create.isPending || update.isPending;

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    const dto = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      categoryId: form.categoryId,
      stationId: form.stationId || null,
      price: Number(form.price),
      taxRatePercent: Number(form.tax),
      imageUrl: form.imageUrl || null,
      isVeg: form.isVeg,
      isVegan: form.isVegan,
      isJain: form.isJain,
      spiceLevel: form.spiceLevel,
      availableFrom: form.availableFrom || null,
      availableTo: form.availableTo || null,
      modifierGroupIds: form.groups,
    };
    const done = {
      onSuccess: () => {
        toast.success(item ? `${dto.name} saved` : `${dto.name} is on the menu`);
        onClose();
      },
      onError: (error: Error) => toast.error(error.message),
    };
    if (item) update.mutate({ id: item.id, dto }, done);
    else create.mutate({ ...dto, isHalal: false, isGlutenFree: false, allergens: [], isActive: true }, done);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
        <form onSubmit={save} className="space-y-5">
          <DialogHeader><DialogTitle>{item ? `Edit ${item.name}` : "New dish"}</DialogTitle></DialogHeader>
          <div className="flex gap-4">
            <div className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-muted">
              <label className="flex size-full cursor-pointer flex-col items-center justify-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                <DishImage name={form.name} category={categories?.find((c) => c.id === form.categoryId)?.name} imageUrl={form.imageUrl} className="absolute inset-0 size-full" />
                {!form.imageUrl && <span className="relative mt-auto flex w-full items-center justify-center gap-1 bg-black/65 py-1.5 text-white"><ImagePlus className="size-3.5" /> {upload.isPending ? "Uploading…" : "Add yours"}</span>}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="sr-only"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) upload.mutate(file, { onSuccess: ({ url }) => set({ imageUrl: url }), onError: (error) => toast.error(error.message) });
                  }}
                />
              </label>
              {form.imageUrl && <button type="button" aria-label="Remove photo" onClick={() => set({ imageUrl: "" })} className="absolute top-1 right-1 rounded-full bg-card p-1 shadow-xs"><X className="size-3" /></button>}
            </div>
            <div className="min-w-0 flex-1 space-y-3">
              <Field label="Name">{(id) => <Input id={id} required autoFocus={!item} value={form.name} onChange={(e) => set({ name: e.target.value })} />}</Field>
              <Textarea aria-label="Description" placeholder="One line that sells it. Guests see this on the QR menu." rows={2} value={form.description} onChange={(e) => set({ description: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Price, GST included">{(id) => <Input id={id} type="number" inputMode="decimal" min="0" step="0.01" required value={form.price} onChange={(e) => set({ price: e.target.value })} />}</Field>
            <Field label="GST %">{(id) => <Input id={id} type="number" inputMode="decimal" min="0" max="100" step="0.01" required value={form.tax} onChange={(e) => set({ tax: e.target.value })} />}</Field>
            <Field label="Category">{(id) => <NativeSelect id={id} required value={form.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</NativeSelect>}</Field>
            <Field label="Cooked at">{(id) => <NativeSelect id={id} value={form.stationId} onChange={(e) => set({ stationId: e.target.value })}><option value="">No station</option>{stations.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</NativeSelect>}</Field>
            <Field label="Served from" hint="On the QR menu. Empty means all day.">{(id) => <Input id={id} type="time" value={form.availableFrom} onChange={(e) => set({ availableFrom: e.target.value })} />}</Field>
            <Field label="Until">{(id) => <Input id={id} type="time" value={form.availableTo} onChange={(e) => set({ availableTo: e.target.value })} />}</Field>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-sm">
            {DIET.map(({ key, label }) => (
              <label key={key} className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-[var(--primary)]" checked={form[key]} onChange={(e) => set({ [key]: e.target.checked })} />{label}</label>
            ))}
            <NativeSelect aria-label="Spice" className="w-36" value={form.spiceLevel} onChange={(e) => set({ spiceLevel: e.target.value as MenuItemDto["spiceLevel"] })}>{SPICE.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</NativeSelect>
          </div>
          {groups.length > 0 && (
            <fieldset>
              <legend className="text-sm font-medium">Add-ons offered with it</legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {groups.map((group) => (
                  <label key={group.id} className="flex items-start gap-2 text-sm">
                    <input type="checkbox" className="mt-0.5 size-4 accent-[var(--primary)]" checked={form.groups.includes(group.id)} onChange={(e) => set({ groups: e.target.checked ? [...form.groups, group.id] : form.groups.filter((id) => id !== group.id) })} />
                    <span>{group.name}<span className="block text-xs text-muted-foreground">{group.modifiers.map((m) => m.name).join(", ")}</span></span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving || upload.isPending}>{saving ? "Saving…" : item ? "Save" : "Add dish"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
