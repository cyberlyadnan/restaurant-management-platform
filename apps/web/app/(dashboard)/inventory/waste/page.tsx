"use client";

import { LogWasteDialog } from "@/components/inventory/log-waste-dialog";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { DataTable } from "@/components/kit/table";
import { useBranch } from "@/hooks/use-branch";
import { useWasteLogs } from "@/hooks/use-inventory";
import { formatCurrency, humanize } from "@/lib/format";

export default function WastePage() {
  const { branchId } = useBranch();
  const { data: logs, isLoading } = useWasteLogs(branchId);

  const totalCost = logs?.reduce((sum, l) => sum + Number(l.quantity) * Number(l.unitCostAtWaste), 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-end">
        <LogWasteDialog branchId={branchId} />
      </div>

      {typeof totalCost === "number" && logs && logs.length > 0 && (
        <Card className="flex items-center gap-3 p-5">
          <div>
            <p className="text-xs text-muted-foreground">Total cost of waste on record</p>
            <p className="text-xl font-semibold tabular-nums text-destructive">{formatCurrency(totalCost)}</p>
          </div>
        </Card>
      )}

      <Card className="overflow-hidden p-0">
        {isLoading ? (
          <div className="flex flex-col gap-2 p-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-12 rounded-lg" />
            ))}
          </div>
        ) : logs && logs.length > 0 ? (
          <DataTable
            rows={logs}
            rowKey={(log) => log.id}
            columns={[
              { key: "ingredient", header: "Ingredient", cell: (log) => <span className="font-medium">{log.ingredient.name}</span> },
              {
                key: "quantity",
                header: "Quantity",
                align: "right",
                cell: (log) => (
                  <>
                    {log.quantity} {log.ingredient.unit}
                  </>
                ),
              },
              { key: "reason", header: "Reason", cell: (log) => <Badge variant="outline">{humanize(log.reason)}</Badge> },
              {
                key: "cost",
                header: "Cost",
                align: "right",
                cell: (log) => (
                  <span className="text-destructive">{formatCurrency(Number(log.quantity) * Number(log.unitCostAtWaste))}</span>
                ),
              },
              { key: "logged-by", header: "Logged by", cell: (log) => <span className="text-muted-foreground">{log.createdBy.name}</span> },
              {
                key: "date",
                header: "Date",
                cell: (log) => <span className="text-muted-foreground">{new Date(log.createdAt).toLocaleDateString()}</span>,
              },
            ]}
          />
        ) : (
          <div className="flex flex-col items-center gap-2 py-16 text-center">
            <p className="text-sm font-medium text-foreground">No waste logged</p>
            <p className="text-sm text-muted-foreground">Log spoiled, damaged, or expired stock to track cost of waste.</p>
          </div>
        )}
      </Card>
    </div>
  );
}
