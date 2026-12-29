"use client";

import Link from "next/link";
import { CreatePoDialog } from "@/components/inventory/create-po-dialog";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { DataTable } from "@/components/kit/table";
import { useBranch } from "@/hooks/use-branch";
import { usePurchaseOrders, type PurchaseOrder } from "@/hooks/use-inventory";
import { formatCurrency, humanize } from "@/lib/format";

const STATUS_VARIANT: Record<PurchaseOrder["status"], "default" | "secondary" | "outline" | "destructive"> = {
  DRAFT: "secondary",
  SENT: "outline",
  PARTIALLY_RECEIVED: "outline",
  RECEIVED: "default",
  CANCELLED: "destructive",
};

export default function PurchaseOrdersPage() {
  const { branchId } = useBranch();
  const { data: orders, isLoading } = usePurchaseOrders(branchId);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-end">
        <CreatePoDialog branchId={branchId} />
      </div>

      <Card className="overflow-hidden p-0">
        {isLoading ? (
          <div className="flex flex-col gap-2 p-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-12 rounded-lg" />
            ))}
          </div>
        ) : orders && orders.length > 0 ? (
          <DataTable
            rows={orders}
            rowKey={(po) => po.id}
            columns={[
              {
                key: "po",
                header: "PO #",
                cell: (po) => (
                  <Link href={`/inventory/purchase-orders/${po.id}`} className="font-medium text-foreground hover:underline">
                    {po.poNumber}
                  </Link>
                ),
              },
              { key: "supplier", header: "Supplier", cell: (po) => <span className="text-muted-foreground">{po.supplier.name}</span> },
              { key: "status", header: "Status", cell: (po) => <Badge variant={STATUS_VARIANT[po.status]}>{humanize(po.status)}</Badge> },
              { key: "items", header: "Items", align: "right", cell: (po) => po.items.length },
              { key: "total", header: "Total", align: "right", cell: (po) => formatCurrency(po.totalAmount) },
              {
                key: "created",
                header: "Created",
                cell: (po) => <span className="text-muted-foreground">{new Date(po.createdAt).toLocaleDateString()}</span>,
              },
            ]}
          />
        ) : (
          <div className="flex flex-col items-center gap-2 py-16 text-center">
            <p className="text-sm font-medium text-foreground">No purchase orders yet</p>
            <p className="text-sm text-muted-foreground">Create one to start tracking what you&apos;ve ordered from suppliers.</p>
          </div>
        )}
      </Card>
    </div>
  );
}
