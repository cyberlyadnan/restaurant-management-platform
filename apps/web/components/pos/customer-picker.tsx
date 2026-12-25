"use client";

import { Search, UserPlus, UserRound, X } from "lucide-react";
import { useState } from "react";
import { AddCustomerDialog } from "@/components/customers/add-customer-dialog";
import { Button } from "@/components/ui/button";
import { useCustomers } from "@/hooks/use-customers";
import type { OrderCustomer } from "@/hooks/use-orders";

export function CustomerPicker({
  branchId,
  customer,
  onSelect,
}: {
  branchId: string | null;
  customer: OrderCustomer | null;
  onSelect: (customer: OrderCustomer | null) => void;
}) {
  const [search, setSearch] = useState("");
  const { data: matches } = useCustomers(branchId, search.length >= 2 ? search : undefined);

  if (customer) {
    return (
      <div className="flex items-center gap-3 rounded-lg border px-3 py-2">
        <UserRound className="size-4 shrink-0 text-muted-foreground" />
        <p className="min-w-0 flex-1 text-sm">
          <span className="block truncate font-medium">{customer.name ?? customer.phone}</span>
          <span className="block text-xs text-muted-foreground">
            {customer.phone}, {customer.loyaltyPoints} points
          </span>
        </p>
        <button type="button" onClick={() => onSelect(null)} aria-label="Remove guest from the bill" className="rounded-md p-1.5 text-muted-foreground hover:text-foreground">
          <X className="size-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="relative flex items-center gap-1.5">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          aria-label="Add a guest by name or phone"
          placeholder="Guest name or phone"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-9 w-full rounded-lg border border-input bg-card pr-3 pl-9 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </div>
      <AddCustomerDialog
        branchId={branchId}
        onCreated={onSelect}
        trigger={
          <Button type="button" variant="outline">
            <UserPlus /> New
          </Button>
        }
      />
      {search.length >= 2 && matches && (
        <ul className="absolute inset-x-0 top-full z-20 mt-1 max-h-56 overflow-y-auto rounded-lg bg-popover p-1 shadow-lg ring-1 ring-border">
          {matches.slice(0, 6).map((m) => (
            <li key={m.id}>
              <button
                type="button"
                className="flex w-full items-center justify-between gap-3 rounded-md px-2.5 py-2 text-left text-sm hover:bg-muted"
                onClick={() => {
                  onSelect(m);
                  setSearch("");
                }}
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium">{m.name ?? "No name"}</span>
                  <span className="block text-xs text-muted-foreground">{m.phone}</span>
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">{m.loyaltyPoints} points</span>
              </button>
            </li>
          ))}
          {matches.length === 0 && <li className="px-2.5 py-3 text-sm text-muted-foreground">No guest found. Choose New to add one.</li>}
        </ul>
      )}
    </div>
  );
}
