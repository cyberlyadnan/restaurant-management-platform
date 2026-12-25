"use client";

import { useSyncExternalStore } from "react";
import type { CartLine } from "./cart-line";

export type PosOrderType = "DINE_IN" | "TAKEAWAY" | "DELIVERY";
export interface HeldOrder {
  id: string;
  label: string;
  heldAt: string;
  orderType: PosOrderType;
  tableId: string;
  lines: CartLine[];
}

// Held carts stay on this till: nothing has been sent to the kitchen yet, so
// the server has no order to keep.
const key = (branchId: string) => `restropulse_held_${branchId}`;
const listeners = new Set<() => void>();
const EMPTY: HeldOrder[] = [];
const cache = new Map<string, { raw: string | null; value: HeldOrder[] }>();

function read(branchId: string | null): HeldOrder[] {
  if (!branchId) return EMPTY;
  const raw = localStorage.getItem(key(branchId));
  const cached = cache.get(branchId);
  if (cached && cached.raw === raw) return cached.value;
  let value = EMPTY;
  try {
    value = raw ? JSON.parse(raw) : EMPTY;
  } catch {
    // A damaged entry is worth less than a working till.
  }
  cache.set(branchId, { raw, value });
  return value;
}

export function useHeldOrders(branchId: string | null) {
  const held = useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      window.addEventListener("storage", notify);
      return () => {
        listeners.delete(notify);
        window.removeEventListener("storage", notify);
      };
    },
    () => read(branchId),
    () => EMPTY,
  );
  const write = (next: HeldOrder[]) => {
    if (!branchId) return;
    localStorage.setItem(key(branchId), JSON.stringify(next));
    listeners.forEach((notify) => notify());
  };
  return {
    held,
    hold: (order: Omit<HeldOrder, "id" | "heldAt">) =>
      write([{ ...order, id: crypto.randomUUID?.() ?? String(Date.now()), heldAt: new Date().toISOString() }, ...held].slice(0, 30)),
    drop: (id: string) => write(held.filter((h) => h.id !== id)),
  };
}
