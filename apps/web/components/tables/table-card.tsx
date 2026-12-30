"use client";

import { ArrowRightLeft, Merge, MoreVertical, QrCode, Split, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useUnmergeTable, useUpdateTableStatus, type RestaurantTable } from "@/hooks/use-tables";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import { BillTableDialog } from "./bill-table-dialog";
import { ElapsedTimer } from "./elapsed-timer";
import { MergeTableDialog } from "./merge-table-dialog";
import { MoveTableDialog } from "./move-table-dialog";
import { TableQrDialog } from "./table-qr-dialog";
import { TableShapeIcon } from "./table-shape-icon";
import { TABLE_STATUS, TABLE_STATUSES, tableName } from "./table-status";

export function TableCard({
  table,
  allTables,
  branchId,
  highlighted = false,
}: {
  table: RestaurantTable;
  allTables: RestaurantTable[];
  branchId: string | null;
  /** The table a notification was about: scrolled to and outlined. */
  highlighted?: boolean;
}) {
  const router = useRouter();
  const updateStatus = useUpdateTableStatus(branchId);
  const unmerge = useUnmergeTable(branchId);
  const [dialog, setDialog] = useState<"qr" | "merge" | "move" | "bill" | null>(null);
  const status = TABLE_STATUS[table.status];
  const showSelf = useCallback((node: HTMLElement | null) => node?.scrollIntoView({ block: "center" }), []);
  const order = () => router.push(`/pos?tableId=${table.id}`);
  const set = (next: RestaurantTable["status"]) => updateStatus.mutate({ id: table.id, status: next });
  const dialogProps = (name: NonNullable<typeof dialog>) => ({
    open: dialog === name,
    onOpenChange: (open: boolean) => setDialog(open ? name : null),
  });

  return (
    <>
      <article ref={highlighted ? showSelf : undefined} className={cn("flex min-w-0 flex-col rounded-2xl border p-4 transition-colors", status.tile, highlighted && "ring-3 ring-primary")}>
        <div className="flex items-start gap-3">
          <TableShapeIcon shape={table.shape} capacity={table.capacity} className="mt-0.5 size-8 shrink-0 opacity-70" />
          <div className="min-w-0 flex-1">
            <h3 className="font-heading text-lg leading-tight font-semibold break-words">{tableName(table)}</h3>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-sm opacity-80">
              <span className="inline-flex items-center gap-1">
                <Users className="size-3.5" /> {table.capacity}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className={cn("size-2 rounded-full", status.dot)} /> {status.label}
              </span>
            </p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button variant="ghost" size="icon-sm" className="-mt-1 -mr-1.5" aria-label={`More for ${tableName(table)}`} />}
            >
              <MoreVertical />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              {TABLE_STATUSES.filter((s) => s !== table.status).map((s) => (
                <DropdownMenuItem key={s} onClick={() => set(s)}>
                  <span className={cn("mx-1 size-2 rounded-full", TABLE_STATUS[s].dot)} /> Mark {TABLE_STATUS[s].label.toLowerCase()}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setDialog("qr")}>
                <QrCode /> Table QR code
              </DropdownMenuItem>
              {table.status === "OCCUPIED" && (
                <>
                  <DropdownMenuItem onClick={() => setDialog("move")}>
                    <ArrowRightLeft /> Move to another table
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setDialog("merge")}>
                    <Merge /> Merge with a table
                  </DropdownMenuItem>
                </>
              )}
              {table.mergedWithTableId && (
                <DropdownMenuItem
                  onClick={() =>
                    unmerge.mutate(table.id, {
                      onSuccess: () => toast.success("Tables separated"),
                      onError: (err) => toast.error(err instanceof ApiError ? err.message : "Could not separate the tables"),
                    })
                  }
                >
                  <Split /> Separate table
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <p className="mt-3 min-h-5 text-sm opacity-80">
          {table.mergedWithTable ? (
            `Joined to table ${table.mergedWithTable.number}`
          ) : table.mergedTables?.length ? (
            `Joined with ${table.mergedTables.map((m) => m.number).join(", ")}`
          ) : table.status === "OCCUPIED" ? (
            <ElapsedTimer since={table.statusSince} className="inline-flex items-center gap-1.5 tabular-nums" />
          ) : null}
        </p>

        <div className="mt-3 flex gap-2">
          {table.status === "AVAILABLE" && (
            <Button variant="outline" className="flex-1" onClick={order}>
              Start order
            </Button>
          )}
          {table.status === "OCCUPIED" && (
            <>
              <Button variant="outline" className="flex-1" onClick={order}>
                Add items
              </Button>
              <Button className="flex-1" onClick={() => setDialog("bill")}>
                Bill
              </Button>
            </>
          )}
          {table.status === "RESERVED" && (
            <>
              <Button variant="outline" className="flex-1" onClick={() => set("AVAILABLE")}>
                Release
              </Button>
              <Button className="flex-1" onClick={() => set("OCCUPIED")}>
                Seat guests
              </Button>
            </>
          )}
          {(table.status === "CLEANING" || table.status === "OUT_OF_SERVICE") && (
            <Button variant="outline" className="flex-1" onClick={() => set("AVAILABLE")}>
              {table.status === "CLEANING" ? "Ready again" : "Bring back"}
            </Button>
          )}
        </div>
      </article>

      <TableQrDialog table={table} branchId={branchId} {...dialogProps("qr")} />
      <MoveTableDialog branchId={branchId} table={table} allTables={allTables} {...dialogProps("move")} />
      <MergeTableDialog branchId={branchId} table={table} allTables={allTables} {...dialogProps("merge")} />
      <BillTableDialog branchId={branchId} table={table} {...dialogProps("bill")} />
    </>
  );
}
