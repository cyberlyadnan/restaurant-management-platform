"use client";

import { Users } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ElapsedTimer } from "@/components/tables/elapsed-timer";
import { TableShapeIcon } from "@/components/tables/table-shape-icon";
import { TABLE_STATUS, tableName } from "@/components/tables/table-status";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Floor, RestaurantTable } from "@/hooks/use-tables";
import { cn } from "@/lib/utils";

// A click-to-order table grid, purpose-built for POS: pick a table, land
// straight in the menu. Deliberately a separate, simpler component from
// components/tables/table-tile.tsx (no status dropdown, QR, merge, or bill
// dialog here — that's the Tables page's job) so the Tables tab itself
// stays untouched.
export function PosTablePicker({
  floors,
  onSelect,
}: {
  floors: Floor[];
  onSelect: (table: RestaurantTable) => void;
}) {
  const [activeFloorId, setActiveFloorId] = useState<string | undefined>(undefined);
  const activeFloor = floors.find((f) => f.id === (activeFloorId ?? floors[0]?.id));

  if (floors.length === 0) {
    return <p className="py-10 text-center text-sm text-muted-foreground">No tables set up yet. <Link href="/tables" className="font-medium text-primary underline-offset-4 hover:underline">Add your tables</Link>, or bill a takeaway.</p>;
  }

  return (
    <div className="flex h-full flex-col gap-4">
      {floors.length > 1 && (
        <Tabs value={activeFloorId ?? floors[0].id} onValueChange={setActiveFloorId}>
          <TabsList>
            {floors.map((floor) => (
              <TabsTrigger key={floor.id} value={floor.id}>
                {floor.name}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}

      <div className="grid flex-1 auto-rows-min grid-cols-3 items-start gap-3 overflow-y-auto pb-2 sm:grid-cols-4 lg:grid-cols-5">
        {activeFloor?.tables.map((table) => {
          const clickable = table.status !== "CLEANING" && table.status !== "OUT_OF_SERVICE";
          return (
            <button
              key={table.id}
              type="button"
              disabled={!clickable}
              title={TABLE_STATUS[table.status].label}
              onClick={() => onSelect(table)}
              className={cn(
                "flex h-28 flex-col items-center justify-center gap-1 rounded-2xl border p-3 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                clickable && "cursor-pointer",
                !clickable && "cursor-not-allowed",
                TABLE_STATUS[table.status].tile,
              )}
            >
              <TableShapeIcon shape={table.shape} capacity={table.capacity} className="h-6 w-6" />
              <span className="text-sm font-semibold">{tableName(table)}</span>
              <span className="flex items-center gap-1 text-[11px] opacity-80">
                <Users className="h-3 w-3" />
                {table.capacity}
              </span>
              {(table.status === "OCCUPIED" || table.status === "RESERVED") && (
                <ElapsedTimer since={table.statusSince} className="flex items-center gap-1 text-xs opacity-80 tabular-nums" />
              )}
            </button>
          );
        })}
        {activeFloor?.tables.length === 0 && (
          <p className="col-span-full py-10 text-center text-sm text-muted-foreground">
            No tables on this floor yet.
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
        {(["AVAILABLE", "OCCUPIED", "RESERVED", "CLEANING"] as const).map((key) => (
          <Legend key={key} color={TABLE_STATUS[key].dot} label={TABLE_STATUS[key].label} />
        ))}
      </div>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className={cn("h-2.5 w-2.5 rounded-full", color)} />
      {label}
    </div>
  );
}
