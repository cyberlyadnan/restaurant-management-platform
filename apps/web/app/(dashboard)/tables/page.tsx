"use client";

import { LayoutGrid, Map as MapIcon, Pencil, Plus } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Segmented } from "@/components/kit/form";
import { Async, EmptyState, PageHeader } from "@/components/kit/page";
import { AddFloorDialog } from "@/components/tables/add-floor-dialog";
import { EditableTableTile } from "@/components/tables/editable-table-tile";
import { RenameFloorDialog } from "@/components/tables/rename-floor-dialog";
import { TableCard } from "@/components/tables/table-card";
import { TableEditorDialog } from "@/components/tables/table-editor-dialog";
import { TABLE_STATUS, TABLE_STATUSES } from "@/components/tables/table-status";
import { TableTile } from "@/components/tables/table-tile";
import { Button } from "@/components/ui/button";
import { TablesAside } from "@/editions/slots/professional";
import { useBranch } from "@/hooks/use-branch";
import { useEntitlements } from "@/hooks/use-entitlements";
import { useFloors, type Floor, type RestaurantTable } from "@/hooks/use-tables";
import { cn } from "@/lib/utils";

type StatusFilter = "ALL" | RestaurantTable["status"];

export default function TablesPage() {
  return (
    <Suspense fallback={null}>
      <LinkedTables />
    </Suspense>
  );
}

/** Starts afresh on the right floor whenever a notification points at another table. */
function LinkedTables() {
  const linkedId = useSearchParams().get("table");
  return <Tables key={linkedId} linkedId={linkedId} />;
}

function Tables({ linkedId }: { linkedId: string | null }) {
  const { branchId } = useBranch();
  const floors = useFloors(branchId);
  const [view, setView] = useState<"list" | "plan">("list");
  const [editing, setEditing] = useState(false);

  return (
    <>
      <PageHeader
        title="Tables"
        description={editing ? "Drag tables to match your room. Positions save as you drop them." : "Tap a table to start an order, add items or bill it."}
      >
        {!editing && (
          <Segmented
            label="View"
            value={view}
            onChange={setView}
            options={[
              { value: "list", label: <span className="flex items-center gap-1.5"><LayoutGrid className="size-4" /> List</span> },
              { value: "plan", label: <span className="flex items-center gap-1.5"><MapIcon className="size-4" /> Floor plan</span> },
            ]}
          />
        )}
        <Button variant={editing ? "default" : "outline"} onClick={() => setEditing(!editing)}>
          <Pencil /> {editing ? "Done" : "Edit layout"}
        </Button>
      </PageHeader>
      <Async query={floors}>
        {(data) =>
          data.length === 0 ? (
            <EmptyState icon={LayoutGrid} title="No floors yet" action={<AddFloorDialog branchId={branchId} />}>
              Add the ground floor, terrace or garden, then place your tables on it.
            </EmptyState>
          ) : (
            <FloorView floors={data} branchId={branchId} plan={view === "plan"} editing={editing} linkedId={linkedId} />
          )
        }
      </Async>
    </>
  );
}

function FloorView({ floors, branchId, plan, editing, linkedId }: { floors: Floor[]; branchId: string | null; plan: boolean; editing: boolean; linkedId: string | null }) {
  const { has } = useEntitlements();
  const [floorId, setFloorId] = useState((floors.find((f) => f.tables.some((t) => t.id === linkedId)) ?? floors[0]).id);
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const [editor, setEditor] = useState<{ table: RestaurantTable | null; key: number; open: boolean }>({ table: null, key: 0, open: false });
  const edit = (table: RestaurantTable | null) => setEditor((was) => ({ table, key: was.key + 1, open: true }));

  const floor = floors.find((f) => f.id === floorId) ?? floors[0];
  const allTables = floors.flatMap((f) => f.tables);
  const countOf = (status: RestaurantTable["status"]) => floor.tables.filter((t) => t.status === status).length;
  const visible = filter === "ALL" ? floor.tables : floor.tables.filter((t) => t.status === filter);
  const showAside = has("waitlist") && !editing;
  const width = Math.max(650, ...floor.tables.map((t) => t.posX + t.width + 40));
  const height = Math.max(380, ...floor.tables.map((t) => t.posY + t.height + 40));

  return (
    <div className={cn("grid items-start gap-6", showAside && "xl:grid-cols-[1fr_19rem]")}>
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {floors.length > 1 && (
            <Segmented label="Floor" value={floor.id} onChange={setFloorId} options={floors.map((f) => ({ value: f.id, label: f.name }))} />
          )}
          {editing ? (
            <>
              <RenameFloorDialog key={floor.id} branchId={branchId} floorId={floor.id} currentName={floor.name} />
              <AddFloorDialog branchId={branchId} />
              <Button size="sm" onClick={() => edit(null)}>
                <Plus /> Add table
              </Button>
            </>
          ) : (
            <Segmented
              label="Show"
              value={filter}
              onChange={setFilter}
              options={[
                { value: "ALL" as StatusFilter, label: `All ${floor.tables.length}` },
                ...TABLE_STATUSES.filter((s) => countOf(s) > 0).map((s) => ({
                  value: s as StatusFilter,
                  label: (
                    <span className="flex items-center gap-1.5">
                      <span className={cn("size-2 rounded-full", TABLE_STATUS[s].dot)} /> {TABLE_STATUS[s].label} {countOf(s)}
                    </span>
                  ),
                })),
              ]}
            />
          )}
        </div>

        {plan || editing ? (
          <div className="scroll-slim overflow-auto rounded-2xl border bg-card shadow-card">
            <div
              className="relative m-5"
              style={{ width, height, backgroundImage: "radial-gradient(var(--border) 1.2px, transparent 1.2px)", backgroundSize: "20px 20px" }}
            >
              {floor.tables.map((table) =>
                editing ? (
                  <EditableTableTile key={table.id} table={table} branchId={branchId} onEdit={() => edit(table)} />
                ) : (
                  <TableTile
                    key={table.id}
                    table={table}
                    allTables={allTables}
                    branchId={branchId}
                    style={{ left: table.posX, top: table.posY, width: table.width, height: table.height }}
                  />
                ),
              )}
              {floor.tables.length === 0 && <p className="pt-24 text-center text-sm text-muted-foreground">No tables on this floor yet.</p>}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-3">
            {visible.map((table) => (
              <TableCard key={table.id} table={table} allTables={allTables} branchId={branchId} highlighted={table.id === linkedId} />
            ))}
            {visible.length === 0 && (
              <div className="col-span-full">
                <EmptyState title={floor.tables.length ? "No tables in this state" : "No tables on this floor yet"}>
                  {floor.tables.length ? undefined : "Choose Edit layout to add the first one."}
                </EmptyState>
              </div>
            )}
          </div>
        )}
      </div>
      {showAside && <TablesAside branchId={branchId} availableTables={allTables.filter((t) => t.status === "AVAILABLE")} />}
      <TableEditorDialog
        key={editor.key}
        branchId={branchId}
        floorId={floor.id}
        table={editor.table}
        open={editor.open}
        onOpenChange={(open) => setEditor((was) => ({ ...was, open }))}
      />
    </div>
  );
}
