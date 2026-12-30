"use client";

import type { OrderTypeDto } from "@nodedr-restaurant/types";
import { ListOrdered } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { cartLineKey, type CartLine } from "@/components/pos/cart-line";
import { CartPanel, type CartPanelProps } from "@/components/pos/cart-panel";
import { CheckoutPanel } from "@/components/pos/checkout-panel";
import { useHeldOrders, type PosOrderType } from "@/components/pos/held-orders";
import { ModifierPickerDialog } from "@/components/pos/modifier-picker-dialog";
import { OpenOrdersSheet } from "@/components/pos/open-orders-sheet";
import { PosTablePicker } from "@/components/pos/pos-table-picker";
import { ProductGrid } from "@/components/pos/product-grid";
import { ShiftStatusWidget } from "@/components/pos/shift-status-widget";
import { tableName } from "@/components/tables/table-status";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { DeliveryDialog } from "@/editions/slots/premium";
import { useBranch } from "@/hooks/use-branch";
import { useEntitlements } from "@/hooks/use-entitlements";
import type { MenuItem } from "@/hooks/use-menu";
import { useAddOrderItems, useCreateOrder, useOpenOrders, type OrderCustomer } from "@/hooks/use-orders";
import { useFloors } from "@/hooks/use-tables";
import { formatCurrency } from "@/lib/format";
import { subtotalOf } from "@/lib/pricing-preview";
import { cn } from "@/lib/utils";

export default function PosPage() {
  return (
    <Suspense fallback={null}>
      <Pos />
    </Suspense>
  );
}

function Pos() {
  const { branchId } = useBranch();
  const { has } = useEntitlements();
  const { data: floors } = useFloors(branchId);
  const { data: openOrders } = useOpenOrders(branchId);
  const { held, hold, drop } = useHeldOrders(branchId);
  const createOrder = useCreateOrder(branchId);
  const addItems = useAddOrderItems(branchId);

  const linkedId = useSearchParams().get("tableId");
  const [seenId, setSeenId] = useState(linkedId);
  const [lines, setLines] = useState<CartLine[]>([]);
  const [orderType, setOrderType] = useState<PosOrderType>("DINE_IN");
  const [tableId, setTableId] = useState(linkedId ?? "");
  const [guestName, setGuestName] = useState("");
  const [choosing, setChoosing] = useState<MenuItem | null>(null);
  const [billing, setBilling] = useState<{ id: string; customer: OrderCustomer | null } | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [delivering, setDelivering] = useState(false);

  // A notification can point at another table while this screen is open. Dishes
  // already in the cart belong to the table chosen before, so those stay put.
  if (linkedId !== seenId) {
    setSeenId(linkedId);
    if (linkedId && lines.length === 0) {
      setOrderType("DINE_IN");
      setTableId(linkedId);
    }
  }
  useEffect(() => {
    if (linkedId && lines.length > 0) toast("Send or hold this order first, then open the other table");
    // Only when the link changes, not on every dish added.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkedId]);

  const tables = floors?.flatMap((f) => f.tables) ?? [];
  const table = tables.find((t) => t.id === tableId);
  const existing = orderType === "DINE_IN" && tableId ? openOrders?.find((o) => o.table?.id === tableId) : undefined;
  const orderTypes: { value: PosOrderType; label: string }[] = [
    { value: "DINE_IN", label: "Dine in" },
    { value: "TAKEAWAY", label: "Takeaway" },
    ...(DeliveryDialog && has("delivery") ? [{ value: "DELIVERY" as const, label: "Delivery" }] : []),
  ];

  const quantities = useMemo(() => {
    const map = new Map<string, number>();
    for (const line of lines) map.set(line.menuItemId, (map.get(line.menuItemId) ?? 0) + line.quantity);
    return map;
  }, [lines]);

  const add = (item: MenuItem, modifierIds: string[] = [], modifierLabel = "") => {
    const extra = item.modifierGroups
      .flatMap((g) => g.modifierGroup.modifiers)
      .filter((m) => modifierIds.includes(m.id))
      .reduce((sum, m) => sum + Number(m.priceAdjustment), 0);
    const key = cartLineKey(item.id, modifierIds);
    setLines((was) =>
      was.some((l) => l.key === key)
        ? was.map((l) => (l.key === key ? { ...l, quantity: l.quantity + 1 } : l))
        : [...was, { key, menuItemId: item.id, name: item.name, unitPrice: Number(item.price) + extra, quantity: 1, modifierIds, modifierLabel, isVeg: item.isVeg }],
    );
  };

  const reset = () => {
    setLines([]);
    setBilling(null);
    setTableId("");
    setGuestName("");
    setCartOpen(false);
    setDelivering(false);
  };

  const items = lines.map(({ menuItemId, quantity, modifierIds, kitchenNote }) => ({
    menuItemId,
    quantity,
    modifierIds,
    kitchenNote: kitchenNote || undefined,
  }));

  const submit = () => {
    if (orderType === "DELIVERY") {
      setCartOpen(false);
      setDelivering(true);
      return;
    }
    const onSuccess = (order: { id: string; orderNumber: string }) => {
      toast.success(`Order #${order.orderNumber.split("-").pop()} sent to the kitchen`);
      setLines([]);
      setCartOpen(false);
      // Takeaway is usually paid at the counter; a table orders again before it asks for the bill.
      if (orderType === "TAKEAWAY") setBilling({ id: order.id, customer: null });
      else reset();
    };
    const onError = (err: Error) => toast.error(err.message);
    if (existing) addItems.mutate({ orderId: existing.id, dto: { items } }, { onSuccess, onError });
    else
      createOrder.mutate(
        {
          type: orderType as OrderTypeDto,
          tableId: orderType === "DINE_IN" ? tableId : undefined,
          guestName: orderType === "TAKEAWAY" ? guestName.trim() || undefined : undefined,
          items,
        },
        { onSuccess, onError },
      );
  };

  const cart: CartPanelProps = {
    lines,
    orderTypes,
    orderType,
    onOrderTypeChange: setOrderType,
    tables,
    tableId,
    onTableChange: setTableId,
    guestName,
    onGuestNameChange: setGuestName,
    onQuantity: (key, delta) => setLines((was) => was.map((l) => (l.key === key ? { ...l, quantity: l.quantity + delta } : l)).filter((l) => l.quantity > 0)),
    onNote: (key, kitchenNote) => setLines((was) => was.map((l) => (l.key === key ? { ...l, kitchenNote } : l))),
    onRemove: (key) => setLines((was) => was.filter((l) => l.key !== key)),
    onHold: () => {
      hold({ label: orderType === "DINE_IN" && table ? tableName(table) : guestName.trim() || `${lines[0].name}${lines.length > 1 ? ` and ${lines.length - 1} more` : ""}`, orderType, tableId, lines });
      toast.success("Order on hold. Find it under Running orders.");
      reset();
    },
    onSubmit: submit,
    isSubmitting: createOrder.isPending || addItems.isPending,
    existingOrder: existing,
    onViewExistingOrder: () => {
      if (!existing) return;
      setCartOpen(false);
      setBilling({ id: existing.id, customer: existing.customer });
    },
  };

  const pickingTable = orderType === "DINE_IN" && !tableId && !billing && lines.length === 0;
  const count = lines.reduce((sum, l) => sum + l.quantity, 0);
  const running = (openOrders?.length ?? 0) + held.length;

  return (
    <div className="flex h-full min-h-[34rem] flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <ShiftStatusWidget branchId={branchId} />
        <Button variant="outline" className="ml-auto" onClick={() => setListOpen(true)}>
          <ListOrdered /> Running orders {running > 0 && <span className="font-semibold tabular-nums">{running}</span>}
        </Button>
      </div>

      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[1fr_23rem] xl:grid-cols-[1fr_26rem]">
        <section className={cn("min-h-0 overflow-hidden rounded-2xl border bg-card shadow-card", billing && "hidden lg:block")}>
          {pickingTable ? (
            <div className="flex h-full min-h-0 flex-col p-4 sm:p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-heading text-xl font-semibold tracking-tight">Which table?</h1>
                <div className="flex flex-wrap gap-2">
                  {orderTypes.slice(1).map((type) => (
                    <Button key={type.value} variant="outline" onClick={() => setOrderType(type.value)}>
                      {type.label}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="min-h-0 flex-1">
                <PosTablePicker floors={floors ?? []} onSelect={(t) => setTableId(t.id)} />
              </div>
            </div>
          ) : (
            <ProductGrid branchId={branchId} quantities={quantities} onSelect={(item) => (item.modifierGroups.length > 0 ? setChoosing(item) : add(item))} />
          )}
        </section>

        <aside className={cn("min-h-0 overflow-hidden rounded-2xl border bg-card shadow-card", !billing && "hidden lg:block")}>
          {billing ? (
            <CheckoutPanel
              key={billing.id}
              orderId={billing.id}
              branchId={branchId}
              initialCustomer={billing.customer}
              onBack={() => setBilling(null)}
              onDone={reset}
            />
          ) : (
            <CartPanel {...cart} />
          )}
        </aside>
      </div>

      {!billing && !pickingTable && (
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="fixed inset-x-3 bottom-3 z-30 flex h-14 items-center justify-between rounded-2xl bg-primary px-5 text-primary-foreground shadow-lg lg:hidden"
        >
          <span className="text-sm">
            {table ? tableName(table) : orderTypes.find((t) => t.value === orderType)?.label}, {count} {count === 1 ? "item" : "items"}
          </span>
          <span className="font-heading text-lg font-semibold">
            {count > 0 ? formatCurrency(subtotalOf(lines.map((l) => l.unitPrice * l.quantity))) : existing ? "Open bill" : "View cart"}
          </span>
        </button>
      )}
      <Sheet open={cartOpen} onOpenChange={setCartOpen}>
        <SheetContent side="bottom" className="gap-0 rounded-t-2xl p-0 pt-8 data-[side=bottom]:h-[88dvh] lg:hidden">
          <SheetTitle className="sr-only">Cart</SheetTitle>
          <CartPanel {...cart} />
        </SheetContent>
      </Sheet>

      <OpenOrdersSheet
        open={listOpen}
        onOpenChange={setListOpen}
        orders={openOrders ?? []}
        held={held}
        onPick={(order) => {
          setListOpen(false);
          setBilling({ id: order.id, customer: order.customer });
        }}
        onResume={(order) => {
          if (lines.length > 0 && !confirm("Replace the dishes in the cart with this held order?")) return;
          setLines(order.lines);
          setOrderType(order.orderType);
          setTableId(order.tableId);
          setBilling(null);
          drop(order.id);
          setListOpen(false);
        }}
        onDrop={drop}
      />
      {DeliveryDialog && delivering && (
        <DeliveryDialog items={items} onOpenChange={setDelivering} onPlaced={reset} />
      )}
      <ModifierPickerDialog
        item={choosing}
        open={!!choosing}
        onOpenChange={(open) => !open && setChoosing(null)}
        onConfirm={(ids, label) => choosing && add(choosing, ids, label)}
      />
    </div>
  );
}
