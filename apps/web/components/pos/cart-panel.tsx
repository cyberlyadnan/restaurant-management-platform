"use client";

import { MessageSquarePlus, Pause, Trash2 } from "lucide-react";
import { useState } from "react";
import { NativeSelect, Segmented } from "@/components/kit/form";
import type { CartLine } from "@/components/pos/cart-line";
import { DietaryBadge } from "@/components/pos/dietary-badge";
import type { PosOrderType } from "@/components/pos/held-orders";
import { Quantity } from "@/components/pos/quantity";
import { tableName } from "@/components/tables/table-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { RestaurantTable } from "@/hooks/use-tables";
import { formatCurrency } from "@/lib/format";
import { subtotalOf } from "@/lib/pricing-preview";

export interface CartPanelProps {
  lines: CartLine[];
  orderTypes: { value: PosOrderType; label: string }[];
  orderType: PosOrderType;
  onOrderTypeChange: (type: PosOrderType) => void;
  tables: RestaurantTable[];
  tableId: string;
  onTableChange: (id: string) => void;
  guestName: string;
  onGuestNameChange: (name: string) => void;
  onQuantity: (key: string, delta: 1 | -1) => void;
  onNote: (key: string, note: string) => void;
  onRemove: (key: string) => void;
  onHold: () => void;
  onSubmit: () => void;
  isSubmitting: boolean;
  existingOrder?: { orderNumber: string; totalAmount: string };
  onViewExistingOrder: () => void;
}

export function CartPanel(props: CartPanelProps) {
  const { lines, orderType, tableId, existingOrder, isSubmitting } = props;
  const subtotal = subtotalOf(lines.map((l) => l.unitPrice * l.quantity));
  const count = lines.reduce((sum, l) => sum + l.quantity, 0);
  const needsTable = orderType === "DINE_IN" && !tableId;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="space-y-2.5 p-4 pb-3">
        <Segmented
          label="Order type"
          value={orderType}
          onChange={props.onOrderTypeChange}
          options={props.orderTypes}
          className="flex w-full [&>button]:h-8 [&>button]:flex-1"
        />
        {orderType === "DINE_IN" ? (
          <NativeSelect aria-label="Table" className="h-10" value={tableId} onChange={(e) => props.onTableChange(e.target.value)}>
            <option value="">Choose a table</option>
            {props.tables.map((t) => (
              <option key={t.id} value={t.id} disabled={t.status === "OUT_OF_SERVICE"}>
                {tableName(t)}
                {t.status === "OCCUPIED" ? " (seated)" : t.status === "RESERVED" ? " (reserved)" : ""}
              </option>
            ))}
          </NativeSelect>
        ) : (
          orderType === "TAKEAWAY" && (
            <Input
              aria-label="Guest name for pickup"
              placeholder="Guest name for pickup (optional)"
              value={props.guestName}
              maxLength={60}
              onChange={(e) => props.onGuestNameChange(e.target.value)}
            />
          )
        )}
        {existingOrder && (
          <button
            type="button"
            onClick={props.onViewExistingOrder}
            className="flex w-full items-center justify-between rounded-lg bg-accent px-3 py-2.5 text-left text-sm text-accent-foreground hover:bg-accent/70"
          >
            <span>
              Order #{existingOrder.orderNumber.split("-").pop()} is open.
              <span className="block text-xs opacity-80">New dishes go to the kitchen as another round.</span>
            </span>
            <span className="shrink-0 font-semibold">Bill {formatCurrency(existingOrder.totalAmount)}</span>
          </button>
        )}
      </div>

      <ul className="scroll-slim min-h-0 flex-1 divide-y overflow-y-auto border-y px-4">
        {lines.map((line) => (
          <CartRow key={line.key} line={line} {...props} />
        ))}
        {lines.length === 0 && (
          <li className="flex h-full min-h-40 items-center justify-center px-6 text-center text-sm text-muted-foreground">
            Tap a dish to start the order.
          </li>
        )}
      </ul>

      <div className="space-y-3 p-4">
        <p className="flex items-baseline justify-between">
          <span className="text-sm text-muted-foreground">{count === 1 ? "1 item" : `${count} items`}, tax included</span>
          <span className="font-heading text-2xl font-semibold">{formatCurrency(subtotal)}</span>
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="lg" onClick={props.onHold} disabled={lines.length === 0 || isSubmitting}>
            <Pause /> Hold
          </Button>
          <Button size="lg" className="flex-1" disabled={lines.length === 0 || needsTable || isSubmitting} onClick={props.onSubmit}>
            {isSubmitting ? "Sending…" : needsTable ? "Choose a table first" : orderType === "DELIVERY" ? "Add address" : "Send to kitchen"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function CartRow({ line, onQuantity, onNote, onRemove }: { line: CartLine } & Pick<CartPanelProps, "onQuantity" | "onNote" | "onRemove">) {
  const [noting, setNoting] = useState(false);
  return (
    <li className="py-3">
      <div className="flex items-start gap-2.5">
        <DietaryBadge isVeg={line.isVeg ?? true} size="sm" className="mt-0.5" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium break-words">{line.name}</p>
          {line.modifierLabel && <p className="text-xs text-muted-foreground">{line.modifierLabel}</p>}
          <p className="mt-0.5 text-sm text-muted-foreground tabular-nums">{formatCurrency(line.unitPrice * line.quantity)}</p>
        </div>
        <Quantity value={line.quantity} onChange={(delta) => onQuantity(line.key, delta)} label={line.name} />
      </div>
      <div className="mt-1 flex items-center gap-1 pl-5">
        {noting || line.kitchenNote ? (
          <Input
            autoFocus={noting}
            aria-label={`Kitchen note for ${line.name}`}
            placeholder="Less spicy, no onion…"
            defaultValue={line.kitchenNote}
            maxLength={120}
            className="h-8"
            onBlur={(e) => {
              onNote(line.key, e.target.value.trim());
              setNoting(false);
            }}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          />
        ) : (
          <button type="button" onClick={() => setNoting(true)} className="flex h-8 items-center gap-1.5 rounded-md px-1.5 text-xs text-muted-foreground hover:text-foreground">
            <MessageSquarePlus className="size-3.5" /> Kitchen note
          </button>
        )}
        <button
          type="button"
          onClick={() => onRemove(line.key)}
          aria-label={`Remove ${line.name}`}
          className="ml-auto flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="size-4" />
        </button>
      </div>
    </li>
  );
}
