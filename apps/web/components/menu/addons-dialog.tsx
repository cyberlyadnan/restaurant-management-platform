"use client";

import { Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Field, NativeSelect } from "@/components/kit/form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useDeleteModifierGroup, useModifierGroups, useSaveModifierGroup, type ModifierGroup } from "@/hooks/use-menu";
import { formatCurrency } from "@/lib/format";

/** Sizes, toppings and the like: groups of choices that dishes can share. */
export function AddonsDialog({ branchId, open, onOpenChange }: { branchId: string | null; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { data: groups = [] } = useModifierGroups(branchId);
  const [editing, setEditing] = useState<ModifierGroup | "new" | null>(null);
  return (
    <Dialog open={open} onOpenChange={(next) => { onOpenChange(next); setEditing(null); }}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        {editing ? (
          <GroupForm key={editing === "new" ? "new" : editing.id} branchId={branchId} group={editing === "new" ? null : editing} onDone={() => setEditing(null)} />
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Add-ons</DialogTitle>
              <DialogDescription>Choices such as size or toppings. Make a group once, then tick it on every dish that offers it.</DialogDescription>
            </DialogHeader>
            <ul className="divide-y">
              {groups.map((group) => (
                <li key={group.id}>
                  <button type="button" onClick={() => setEditing(group)} className="w-full rounded-lg px-2 py-3 text-left hover:bg-muted">
                    <span className="font-medium">{group.name}</span>
                    <span className="block text-sm text-muted-foreground">
                      {group.modifiers.map((m) => (Number(m.priceAdjustment) ? `${m.name} (${formatCurrency(m.priceAdjustment)})` : m.name)).join(", ")}
                    </span>
                  </button>
                </li>
              ))}
              {groups.length === 0 && <li className="py-8 text-center text-sm text-muted-foreground">No add-ons yet.</li>}
            </ul>
            <DialogFooter><Button onClick={() => setEditing("new")}><Plus /> New group</Button></DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function GroupForm({ branchId, group, onDone }: { branchId: string | null; group: ModifierGroup | null; onDone: () => void }) {
  const save = useSaveModifierGroup(branchId);
  const remove = useDeleteModifierGroup(branchId);
  const [name, setName] = useState(group?.name ?? "");
  const [rule, setRule] = useState<"one" | "optional" | "many">(group?.isRequired ? "one" : (group?.maxSelect ?? 1) > 1 ? "many" : "optional");
  const [options, setOptions] = useState(group?.modifiers.map((m) => ({ name: m.name, price: String(Number(m.priceAdjustment)) })) ?? [{ name: "", price: "0" }, { name: "", price: "0" }]);
  const done = { onSuccess: () => { toast.success("Add-ons saved"); onDone(); }, onError: (error: Error) => toast.error(error.message) };

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        const modifiers = options.filter((o) => o.name.trim()).map((o, index) => ({ name: o.name.trim(), priceAdjustment: Number(o.price) || 0, isDefault: rule === "one" && index === 0, sortOrder: index }));
        if (modifiers.length === 0) return toast.error("Add at least one option");
        save.mutate({ id: group?.id, dto: { name: name.trim(), isRequired: rule === "one", minSelect: rule === "one" ? 1 : 0, maxSelect: rule === "many" ? modifiers.length : 1, modifiers } }, done);
      }}
    >
      <DialogHeader><DialogTitle>{group ? group.name : "New add-on group"}</DialogTitle></DialogHeader>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name">{(id) => <Input id={id} required autoFocus placeholder="Size" value={name} onChange={(e) => setName(e.target.value)} />}</Field>
        <Field label="The guest">{(id) => (
          <NativeSelect id={id} value={rule} onChange={(e) => setRule(e.target.value as typeof rule)}>
            <option value="one">must pick one</option><option value="optional">may pick one</option><option value="many">may pick several</option>
          </NativeSelect>
        )}</Field>
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">Options and extra price</p>
        {options.map((option, index) => (
          <div key={index} className="flex gap-2">
            <Input aria-label={`Option ${index + 1}`} placeholder="Large" value={option.name} onChange={(e) => setOptions(options.map((o, i) => (i === index ? { ...o, name: e.target.value } : o)))} />
            <Input aria-label={`Extra price ${index + 1}`} type="number" step="0.01" className="w-28" value={option.price} onChange={(e) => setOptions(options.map((o, i) => (i === index ? { ...o, price: e.target.value } : o)))} />
            <Button type="button" variant="ghost" size="icon" aria-label="Remove option" onClick={() => setOptions(options.filter((_, i) => i !== index))}><X /></Button>
          </div>
        ))}
        <Button type="button" variant="ghost" size="sm" onClick={() => setOptions([...options, { name: "", price: "0" }])}><Plus /> Another option</Button>
      </div>
      <DialogFooter>
        {group && <Button type="button" variant="ghost" className="mr-auto text-destructive" disabled={remove.isPending} onClick={() => confirm(`Delete ${group.name}? It comes off every dish that offers it.`) && remove.mutate(group.id, done)}><Trash2 /> Delete</Button>}
        <Button type="button" variant="outline" onClick={onDone}>Back</Button>
        <Button type="submit" disabled={save.isPending}>Save</Button>
      </DialogFooter>
    </form>
  );
}
