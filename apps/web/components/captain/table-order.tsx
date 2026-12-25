"use client";

import { ArrowLeft, Minus, Plus, Printer, Send, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { cartLineKey, type CartLine } from "@/components/pos/cart-line";
import { ModifierPickerDialog } from "@/components/pos/modifier-picker-dialog";
import { ProductGrid } from "@/components/pos/product-grid";
import { tableName } from "@/components/tables/table-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import type { MenuItem } from "@/hooks/use-menu";
import { useAddOrderItems, useCreateOrder, useOrder } from "@/hooks/use-orders";
import { formatCurrency, humanize, timeAgo } from "@/lib/format";
import { openReceiptPrint } from "@/lib/print";
import type { CaptainTable } from "./types";

/** One table on a waiter's phone: what they have, and what they want next. */
export function TableOrder({ table, branchId, onBack }: { table: CaptainTable; branchId: string; onBack: () => void }) {
  const order = table.orders[0];
  const [adding, setAdding] = useState(!order);
  const [reviewing, setReviewing] = useState(false);
  const [lines, setLines] = useState<CartLine[]>([]);
  const [choosing, setChoosing] = useState<MenuItem | null>(null);
  const create = useCreateOrder(branchId);
  const more = useAddOrderItems(branchId);
  const count = lines.reduce((sum, l) => sum + l.quantity, 0);
  const quantities = useMemo(() => {
    const map = new Map<string, number>();
    for (const line of lines) map.set(line.menuItemId, (map.get(line.menuItemId) ?? 0) + line.quantity);
    return map;
  }, [lines]);

  const add = (item: MenuItem, modifierIds: string[] = [], modifierLabel = "") => {
    const extra = item.modifierGroups.flatMap((g) => g.modifierGroup.modifiers).filter((m) => modifierIds.includes(m.id)).reduce((sum, m) => sum + Number(m.priceAdjustment), 0);
    const key = cartLineKey(item.id, modifierIds);
    setLines((was) =>
      was.some((l) => l.key === key)
        ? was.map((l) => (l.key === key ? { ...l, quantity: l.quantity + 1 } : l))
        : [...was, { key, menuItemId: item.id, name: item.name, unitPrice: Number(item.price) + extra, quantity: 1, modifierIds, modifierLabel, isVeg: item.isVeg }],
    );
  };
  const change = (key: string, patch: Partial<CartLine>) => setLines((was) => was.map((l) => (l.key === key ? { ...l, ...patch } : l)).filter((l) => l.quantity > 0));
  const leave = () => {
    if (count > 0 && !confirm("These dishes have not been sent to the kitchen. Leave anyway?")) return;
    onBack();
  };

  const send = () => {
    const items = lines.map(({ menuItemId, quantity, modifierIds, kitchenNote }) => ({ menuItemId, quantity, modifierIds, kitchenNote: kitchenNote || undefined }));
    const done = {
      onSuccess: () => {
        toast.success(`${count} ${count === 1 ? "dish" : "dishes"} sent to the kitchen`);
        onBack();
      },
      onError: (error: Error) => toast.error(error.message),
    };
    if (order) more.mutate({ orderId: order.id, dto: { items } }, done);
    else create.mutate({ type: "DINE_IN", tableId: table.id, items }, done);
  };

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-border">
      <header className="flex items-center gap-2 border-b p-3">
        <Button size="icon" variant="ghost" aria-label="Back to all tables" onClick={leave}><ArrowLeft /></Button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-heading text-lg leading-tight font-semibold">{tableName(table)}</h1>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><Users className="size-3.5" /> {table.capacity} seats{order && `, ordered ${timeAgo(order.createdAt)}`}</p>
        </div>
        {order && (
          <Button variant="outline" onClick={() => setAdding(!adding)}>{adding ? "See the order" : <><Plus /> Add dishes</>}</Button>
        )}
      </header>
      <div className="min-h-0 flex-1">
        {adding ? (
          <ProductGrid branchId={branchId} quantities={quantities} onSelect={(item) => (item.modifierGroups.length > 0 ? setChoosing(item) : add(item))} />
        ) : (
          order && <CurrentOrder orderId={order.id} branchId={branchId} />
        )}
      </div>
      {count > 0 && (
        <div className="border-t p-3">
          <Button className="h-14 w-full justify-between px-5 text-base" onClick={() => setReviewing(true)}>
            <span>{count} {count === 1 ? "dish" : "dishes"}</span>
            <span className="flex items-center gap-2">Check and send <Send /></span>
          </Button>
        </div>
      )}
      <Sheet open={reviewing} onOpenChange={setReviewing}>
        <SheetContent side="bottom" className="gap-0 rounded-t-2xl data-[side=bottom]:max-h-[88dvh]">
          <SheetHeader>
            <SheetTitle className="font-heading text-xl">Send to the kitchen</SheetTitle>
            <SheetDescription>{tableName(table)}. Read it back to the guest first.</SheetDescription>
          </SheetHeader>
          <ul className="scroll-slim min-h-0 flex-1 divide-y overflow-y-auto px-4">
            {lines.map((line) => (
              <li key={line.key} className="py-3">
                <div className="flex items-center gap-3">
                  <span className="min-w-0 flex-1 font-medium">{line.name}{line.modifierLabel && <span className="block text-sm font-normal text-muted-foreground">{line.modifierLabel}</span>}</span>
                  <Button size="icon" variant="outline" className="size-11" aria-label={`One less ${line.name}`} onClick={() => change(line.key, { quantity: line.quantity - 1 })}><Minus /></Button>
                  <span className="w-6 text-center text-lg font-semibold tabular-nums">{line.quantity}</span>
                  <Button size="icon" variant="outline" className="size-11" aria-label={`One more ${line.name}`} onClick={() => change(line.key, { quantity: line.quantity + 1 })}><Plus /></Button>
                </div>
                <Input aria-label={`Note for ${line.name}`} className="mt-2" maxLength={200} placeholder="Note for the kitchen" value={line.kitchenNote ?? ""} onChange={(e) => change(line.key, { kitchenNote: e.target.value })} />
              </li>
            ))}
          </ul>
          <div className="border-t p-4">
            <Button className="h-14 w-full text-base" disabled={count === 0 || create.isPending || more.isPending} onClick={send}>{create.isPending || more.isPending ? "Sending…" : "Send to the kitchen"}</Button>
          </div>
        </SheetContent>
      </Sheet>
      <ModifierPickerDialog item={choosing} open={!!choosing} onOpenChange={(open) => !open && setChoosing(null)} onConfirm={(ids, label) => choosing && add(choosing, ids, label)} />
    </div>
  );
}

function CurrentOrder({ orderId, branchId }: { orderId: string; branchId: string }) {
  const { data: order } = useOrder(branchId, orderId);
  if (!order) return null;
  return (
    <div className="flex h-full min-h-0 flex-col">
      <ul className="scroll-slim min-h-0 flex-1 divide-y overflow-y-auto px-4">
        {order.items.map((item) => (
          <li key={item.id} className="flex gap-3 py-3">
            <span className="w-7 text-muted-foreground tabular-nums">{item.quantity}×</span>
            <span className="min-w-0 flex-1">
              {item.nameSnapshot}
              {(item.modifiers.length > 0 || item.kitchenNote) && <span className="block text-sm text-muted-foreground">{[...item.modifiers.map((m) => m.nameSnapshot), item.kitchenNote].filter(Boolean).join(", ")}</span>}
            </span>
            <span className="text-sm text-muted-foreground">{humanize(item.status)}</span>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between gap-3 border-t p-4">
        <p className="text-sm text-muted-foreground">Bill so far<span className="block font-heading text-xl font-semibold text-foreground tabular-nums">{formatCurrency(order.totalAmount)}</span></p>
        <Button variant="outline" size="lg" onClick={() => openReceiptPrint(order.id, branchId)}><Printer /> Print the bill</Button>
      </div>
    </div>
  );
}
