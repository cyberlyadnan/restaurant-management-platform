"use client";

import { Trash2 } from "lucide-react";
import type { HeldOrder } from "@/components/pos/held-orders";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import type { OpenOrder } from "@/hooks/use-orders";
import { formatCurrency, humanize, timeAgo } from "@/lib/format";
import { subtotalOf } from "@/lib/pricing-preview";

export function OpenOrdersSheet({
  open,
  onOpenChange,
  orders,
  held,
  onPick,
  onResume,
  onDrop,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orders: OpenOrder[];
  held: HeldOrder[];
  onPick: (order: OpenOrder) => void;
  onResume: (order: HeldOrder) => void;
  onDrop: (id: string) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="gap-0 data-[side=right]:w-[min(26rem,92vw)]">
        <SheetHeader className="border-b">
          <SheetTitle>Running orders</SheetTitle>
          <SheetDescription>Pick one to bill it or add dishes.</SheetDescription>
        </SheetHeader>
        <div className="scroll-slim min-h-0 flex-1 overflow-y-auto">
          {held.length > 0 && (
            <>
              <h3 className="px-4 pt-4 pb-1 text-sm font-semibold">On hold at this till</h3>
              <ul className="divide-y">
                {held.map((h) => (
                  <li key={h.id} className="flex items-center gap-1 pr-2 hover:bg-muted">
                    <button type="button" onClick={() => onResume(h)} className="flex min-w-0 flex-1 items-center justify-between gap-3 px-4 py-3 text-left">
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">{h.label}</span>
                        <span className="block text-xs text-muted-foreground">Not sent to the kitchen, held {timeAgo(h.heldAt)}</span>
                      </span>
                      <span className="text-sm font-semibold tabular-nums">{formatCurrency(subtotalOf(h.lines.map((l) => l.unitPrice * l.quantity)))}</span>
                    </button>
                    <button type="button" aria-label={`Discard ${h.label}`} onClick={() => onDrop(h.id)} className="flex size-9 items-center justify-center rounded-md text-muted-foreground hover:text-destructive">
                      <Trash2 className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
              <h3 className="px-4 pt-5 pb-1 text-sm font-semibold">In the kitchen</h3>
            </>
          )}
          <ul className="divide-y">
            {orders.map((order) => (
              <li key={order.id}>
                <button type="button" onClick={() => onPick(order)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-muted">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">
                      {order.table ? order.table.name || `Table ${order.table.number}` : order.guestName || humanize(order.type)}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      #{order.orderNumber.split("-").pop()}, {order.items.reduce((n, i) => n + i.quantity, 0)} items, {timeAgo(order.createdAt)}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-semibold tabular-nums">{formatCurrency(order.totalAmount)}</span>
                </button>
              </li>
            ))}
          </ul>
          {orders.length === 0 && held.length === 0 && <p className="px-4 py-12 text-center text-sm text-muted-foreground">No running orders.</p>}
        </div>
      </SheetContent>
    </Sheet>
  );
}
