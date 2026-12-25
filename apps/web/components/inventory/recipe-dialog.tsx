"use client";

import { Plus, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { NativeSelect } from "@/components/kit/form";
import { Async } from "@/components/kit/page";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useIngredients, useRecipe, useSetRecipe, type Ingredient, type Recipe } from "@/hooks/use-inventory";
import { formatCurrency } from "@/lib/format";

export interface RecipeDialogProps {
  branchId: string | null;
  item: { id: string; name: string; price: string };
  onClose: () => void;
}

/** What goes into one portion. Drives food cost, stock and the prep list. */
export function RecipeDialog({ branchId, item, onClose }: RecipeDialogProps) {
  const recipe = useRecipe(branchId, item.id);
  const { data: ingredients } = useIngredients(branchId);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Recipe for {item.name}</DialogTitle>
          <DialogDescription>One portion. Stock goes down by this much with every sale.</DialogDescription>
        </DialogHeader>
        <Async query={recipe}>{(data) => ingredients && <RecipeForm branchId={branchId} item={item} recipe={data} ingredients={ingredients} onClose={onClose} />}</Async>
      </DialogContent>
    </Dialog>
  );
}

function RecipeForm({ branchId, item, recipe, ingredients, onClose }: RecipeDialogProps & { recipe: Recipe; ingredients: Ingredient[] }) {
  const save = useSetRecipe(branchId, item.id);
  const [lines, setLines] = useState(recipe.lines.map((l) => ({ ingredientId: l.ingredientId, quantity: String(l.quantity) })));
  const cost = lines.reduce((sum, l) => sum + (Number(l.quantity) || 0) * Number(ingredients.find((i) => i.id === l.ingredientId)?.costPerUnit ?? 0), 0);
  const share = Number(item.price) > 0 ? Math.round((cost / Number(item.price)) * 100) : null;
  const unused = ingredients.filter((i) => !lines.some((l) => l.ingredientId === i.id));

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate(lines.filter((l) => Number(l.quantity) > 0).map((l) => ({ ingredientId: l.ingredientId, quantity: Number(l.quantity) })), {
          onSuccess: () => { toast.success("Recipe saved"); onClose(); },
          onError: (error) => toast.error(error.message),
        });
      }}
    >
      <div className="space-y-2">
        {lines.map((line, index) => {
          const chosen = ingredients.find((i) => i.id === line.ingredientId);
          return (
            <div key={index} className="flex items-center gap-2">
              <NativeSelect aria-label="Ingredient" value={line.ingredientId} onChange={(e) => setLines(lines.map((l, i) => (i === index ? { ...l, ingredientId: e.target.value } : l)))}>
                {ingredients.filter((i) => i.id === line.ingredientId || unused.includes(i)).map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
              </NativeSelect>
              <Input aria-label="Quantity" type="number" min="0" step="0.001" className="w-24" value={line.quantity} onChange={(e) => setLines(lines.map((l, i) => (i === index ? { ...l, quantity: e.target.value } : l)))} />
              <span className="w-12 text-sm text-muted-foreground lowercase">{chosen?.unit}</span>
              <Button type="button" variant="ghost" size="icon" aria-label="Remove ingredient" onClick={() => setLines(lines.filter((_, i) => i !== index))}><X /></Button>
            </div>
          );
        })}
        {lines.length === 0 && <p className="py-4 text-sm text-muted-foreground">No recipe yet, so food cost for this dish is unknown.</p>}
        <Button type="button" variant="ghost" size="sm" disabled={unused.length === 0} onClick={() => setLines([...lines, { ingredientId: unused[0].id, quantity: "" }])}><Plus /> Ingredient</Button>
      </div>
      <p className="mt-4 rounded-lg bg-muted px-4 py-3 text-sm">
        Costs <strong className="tabular-nums">{formatCurrency(cost)}</strong> to make{share !== null && <>, {share}% of the {formatCurrency(item.price)} price</>}.
      </p>
      <DialogFooter className="mt-4"><Button type="submit" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save recipe"}</Button></DialogFooter>
    </form>
  );
}
