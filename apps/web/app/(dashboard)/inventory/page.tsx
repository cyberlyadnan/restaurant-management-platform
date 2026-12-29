"use client";

import { AlertTriangle } from "lucide-react";
import { useState } from "react";
import { AddIngredientDialog } from "@/components/inventory/add-ingredient-dialog";
import { AdjustStockDialog } from "@/components/inventory/adjust-stock-dialog";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { DataTable } from "@/components/kit/table";
import { useBranch } from "@/hooks/use-branch";
import { useIngredients } from "@/hooks/use-inventory";
import { formatCurrency } from "@/lib/format";

export default function InventoryPage() {
  const { branchId } = useBranch();
  const [search, setSearch] = useState("");
  const { data: ingredients, isLoading } = useIngredients(branchId);

  const filtered = ingredients?.filter((i) => i.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Input placeholder="Search ingredients…" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-sm" />
        <AddIngredientDialog branchId={branchId} />
      </div>

      <Card className="overflow-hidden p-0">
        {isLoading ? (
          <div className="flex flex-col gap-2 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 rounded-lg" />
            ))}
          </div>
        ) : filtered && filtered.length > 0 ? (
          <DataTable
            rows={filtered}
            rowKey={(i) => i.id}
            columns={[
              {
                key: "ingredient",
                header: "Ingredient",
                cell: (i) => (
                  <div className="font-medium">
                    <div className="flex items-center gap-2">
                      {i.name}
                      {Number(i.currentStock) <= Number(i.reorderLevel) && (
                        <Badge variant="destructive" className="gap-1">
                          <AlertTriangle className="h-3 w-3" />
                          Low stock
                        </Badge>
                      )}
                    </div>
                  </div>
                ),
              },
              { key: "unit", header: "Unit", cell: (i) => <span className="text-muted-foreground">{i.unit}</span> },
              { key: "current-stock", header: "Current stock", align: "right", cell: (i) => i.currentStock },
              {
                key: "reorder-level",
                header: "Reorder level",
                align: "right",
                cell: (i) => <span className="text-muted-foreground">{i.reorderLevel}</span>,
              },
              { key: "avg-cost-unit", header: "Avg. cost / unit", align: "right", cell: (i) => formatCurrency(i.costPerUnit) },
              {
                key: "stock-value",
                header: "Stock value",
                align: "right",
                cell: (i) => formatCurrency(Number(i.currentStock) * Number(i.costPerUnit)),
              },
              { key: "actions", header: "", cell: (i) => <AdjustStockDialog branchId={branchId} ingredient={i} /> },
            ]}
          />
        ) : (
          <div className="flex flex-col items-center gap-2 py-16 text-center">
            <p className="text-sm font-medium text-foreground">No ingredients yet</p>
            <p className="text-sm text-muted-foreground">Add your raw materials to start recipe costing and stock tracking.</p>
          </div>
        )}
      </Card>
    </div>
  );
}
