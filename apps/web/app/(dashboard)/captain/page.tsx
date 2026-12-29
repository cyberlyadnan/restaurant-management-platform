"use client";

import { BellRing, Check, HandPlatter } from "lucide-react";
import { useState } from "react";
import { TableOrder } from "@/components/captain/table-order";
import type { CaptainFloor, CaptainTable } from "@/components/captain/types";
import { FeatureGate } from "@/components/kit/feature-gate";
import { Segmented } from "@/components/kit/form";
import { Async } from "@/components/kit/page";
import { TABLE_STATUS, tableName } from "@/components/tables/table-status";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/hooks/use-auth";
import { useBranch } from "@/hooks/use-branch";
import { useBranchMutation, useBranchQuery } from "@/hooks/use-branch-api";
import { REQUEST_LABEL } from "@/hooks/use-service-requests";
import { money, timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

export default function CaptainPage() {
  return (
    <FeatureGate feature="captain">
      <Captain />
    </FeatureGate>
  );
}

function Captain() {
  const { branchId } = useBranch();
  const me = useCurrentUser().data?.user;
  // Keyed under "floors" so every order, ticket and table event refreshes it.
  const query = useBranchQuery<CaptainFloor>("floors", "/captain", { refetchInterval: 20_000 });
  const [whose, setWhose] = useState<"mine" | "all">("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const resolve = useBranchMutation<string>((id) => ({ method: "post", path: `/service-requests/${id}/resolve` }), { invalidates: ["floors", "service-requests"] });
  const served = useBranchMutation<string>((id) => ({ method: "post", path: `/captain/tickets/${id}/served` }), { invalidates: ["floors", "kds"] });

  return (
    <Async query={query}>
      {({ floors, calls }) => {
        const all = floors.flatMap((f) => f.tables);
        const open = all.find((t) => t.id === openId);
        if (open && branchId) return <TableOrder key={open.id} table={open} branchId={branchId} onBack={() => setOpenId(null)} />;
        const mine = (t: CaptainTable) => whose === "all" || t.assignedWaiterId === me?.id;
        const ready = all.filter(mine).flatMap((table) => table.orders.flatMap((o) => o.ready.map((ticket) => ({ table, ticket })))).sort((a, b) => (a.ticket.readyAt ?? "").localeCompare(b.ticket.readyAt ?? ""));
        const waiting = calls.flatMap((call) => {
          const table = all.find((t) => t.id === call.tableId);
          return table && mine(table) ? [{ call, table }] : [];
        });
        return (
          <div className="mx-auto max-w-3xl space-y-6 pb-6">
            <div className="flex items-center justify-between gap-3">
              <h1 className="font-heading text-2xl font-semibold tracking-tight">Your floor</h1>
              <Segmented label="Tables" value={whose} onChange={setWhose} options={[{ value: "all", label: "All tables" }, { value: "mine", label: "Mine" }]} />
            </div>

            {waiting.length > 0 && (
              <section aria-label="Guests calling" className="space-y-2">
                {waiting.map(({ call, table }) => (
                  <div key={call.id} className="flex items-center gap-3 rounded-2xl bg-marigold-400 p-3 pl-4 text-[#1c1203]">
                    <BellRing className="size-5 shrink-0" />
                    <p className="min-w-0 flex-1"><span className="font-semibold">{tableName(table)}</span> {REQUEST_LABEL[call.type]}<span className="block text-sm">{timeAgo(call.createdAt)}</span></p>
                    <Button className="h-11 bg-[#1c1203] text-white hover:bg-[#1c1203]/85" disabled={resolve.isPending} onClick={() => resolve.mutate(call.id)}><Check /> Going</Button>
                  </div>
                ))}
              </section>
            )}

            {ready.length > 0 && (
              <section>
                <h2 className="mb-2 font-heading text-lg font-semibold">Ready to serve</h2>
                <ul className="space-y-2">
                  {ready.map(({ table, ticket }) => (
                    <li key={ticket.id} className="flex items-center gap-3 rounded-2xl bg-card p-3 pl-4 shadow-card ring-1 ring-primary/50">
                      <HandPlatter className="size-5 shrink-0 text-primary" />
                      <p className="min-w-0 flex-1"><span className="font-semibold">{tableName(table)}</span><span className="block text-sm text-muted-foreground">{ticket.items.map((i) => `${i.quantity} ${i.name}`).join(", ")}</span></p>
                      <Button className="h-11" disabled={served.isPending} onClick={() => served.mutate(ticket.id)}>Served</Button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {floors.map((floor) => {
              const tables = floor.tables.filter(mine);
              if (tables.length === 0) return null;
              return (
                <section key={floor.id}>
                  <h2 className="mb-2 font-heading text-lg font-semibold">{floor.name}</h2>
                  <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">{tables.map((table) => <li key={table.id}><TableTile table={table} onOpen={() => setOpenId(table.id)} /></li>)}</ul>
                </section>
              );
            })}
            {!all.some(mine) && <p className="rounded-2xl bg-muted p-6 text-center text-sm text-muted-foreground">{all.length ? "No tables are assigned to you yet. Switch to All tables to see the floor." : "Add tables under Tables first."}</p>}
          </div>
        );
      }}
    </Async>
  );
}

function TableTile({ table, onOpen }: { table: CaptainTable; onOpen: () => void }) {
  const order = table.orders[0];
  const total = table.orders.reduce((sum, o) => sum + o.totalAmount, 0);
  const cooking = table.orders.reduce((sum, o) => sum + o.cooking, 0);
  const ready = table.orders.some((o) => o.ready.length > 0);
  const look = TABLE_STATUS[table.status];
  return (
    <button type="button" disabled={table.status === "OUT_OF_SERVICE"} onClick={onOpen} className={cn("flex min-h-28 w-full flex-col justify-between gap-3 rounded-2xl border p-3.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-60", look.tile)}>
      <span className="flex items-start justify-between gap-2">
        <span className="font-heading text-lg leading-tight font-semibold">{tableName(table)}</span>
        <span aria-hidden className={cn("mt-1.5 size-2.5 shrink-0 rounded-full", look.dot)} />
      </span>
      <span className="text-sm">
        {order ? <span className="block text-base font-semibold tabular-nums">{money(total)}</span> : null}
        <span className="text-muted-foreground">{ready ? "Food is ready" : cooking > 0 ? "Cooking" : order ? timeAgo(order.createdAt) : look.label}</span>
      </span>
    </button>
  );
}
