"use client";

import { CheckoutPanel } from "@/components/pos/checkout-panel";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useOpenOrdersForTable } from "@/hooks/use-orders";
import type { RestaurantTable } from "@/hooks/use-tables";
import { tableName } from "./table-status";

/** The billing screen's checkout, opened straight from the floor. */
export function BillTableDialog({
  branchId,
  table,
  open,
  onOpenChange,
}: {
  branchId: string | null;
  table: RestaurantTable;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { data: orders } = useOpenOrdersForTable(branchId, open ? table.id : null);
  const order = orders?.[0];
  const close = () => onOpenChange(false);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="flex h-[min(46rem,92dvh)] flex-col gap-0 overflow-hidden p-0 sm:max-w-md">
        <DialogTitle className="sr-only">Bill for {tableName(table)}</DialogTitle>
        {order ? (
          <CheckoutPanel orderId={order.id} branchId={branchId} initialCustomer={order.customer} onBack={close} onDone={close} />
        ) : (
          <p className="m-auto px-8 text-center text-sm text-muted-foreground">{orders ? "There is no open order on this table." : "Loading the bill…"}</p>
        )}
      </DialogContent>
    </Dialog>
  );
}
