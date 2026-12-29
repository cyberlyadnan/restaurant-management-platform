"use client";

import type { OnlineOrderDecision } from "@nodedr-restaurant/types";
import { Bike, Inbox, MapPin, Phone, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { NativeSelect } from "@/components/kit/form";
import { Async, EmptyState, Panel, Pill } from "@/components/kit/page";
import { DataTable } from "@/components/kit/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useBranchMutation, useBranchQuery } from "@/hooks/use-branch-api";
import { formatDateTime, money, timeAgo } from "@/lib/format";

export interface OnlineOrder {
  id: string;
  isDelivery: boolean;
  status: "PENDING" | "ACCEPTED" | "REJECTED";
  contactName: string;
  contactPhone: string;
  address: string | null;
  landmark: string | null;
  notes: string | null;
  summary: { name: string; quantity: number; lineTotal: number }[];
  total: number;
  rejectReason: string | null;
  createdAt: string;
  order: { id: string; orderNumber: string; status: string } | null;
}

export const useOnlineOrders = (enabled = true) => useBranchQuery<OnlineOrder[]>("online-orders", "/online-orders", { refetchInterval: 20_000, enabled });

export function OrderInbox({ prepMinutes }: { prepMinutes: number }) {
  const query = useOnlineOrders();
  return (
    <Async query={query}>
      {(orders) => {
        const waiting = orders.filter((o) => o.status === "PENDING").reverse();
        return (
          <div className="space-y-5">
            {waiting.length === 0 ? (
              <Panel><EmptyState icon={Inbox} title="No orders waiting">New website orders appear here with an alert. Nothing reaches the kitchen until you accept it.</EmptyState></Panel>
            ) : (
              <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">{waiting.map((o) => <WaitingOrder key={o.id} order={o} prepMinutes={prepMinutes} />)}</ul>
            )}
            <Panel title="Answered in the last day" flush>
              <DataTable
                rows={orders.filter((o) => o.status !== "PENDING")}
                rowKey={(o) => o.id}
                empty="Nothing answered yet today."
                columns={[
                  { key: "name", header: "Guest", cell: (o) => <span className="font-medium">{o.contactName}</span> },
                  { key: "type", header: "Type", from: "sm", cell: (o) => (o.isDelivery ? "Delivery" : "Pickup") },
                  { key: "at", header: "Ordered", from: "md", cell: (o) => formatDateTime(o.createdAt) },
                  { key: "status", header: "Answer", cell: (o) => (o.status === "ACCEPTED" ? <Pill tone="good">Accepted{o.order && ` #${o.order.orderNumber.split("-").pop()}`}</Pill> : <span className="text-muted-foreground">Declined: {o.rejectReason}</span>) },
                  { key: "total", header: "Total", align: "right", cell: (o) => money(o.total) },
                ]}
              />
            </Panel>
          </div>
        );
      }}
    </Async>
  );
}

function WaitingOrder({ order: o, prepMinutes }: { order: OnlineOrder; prepMinutes: number }) {
  const [ready, setReady] = useState(prepMinutes);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("The kitchen is too busy right now");
  const decide = useBranchMutation<OnlineOrderDecision>((body) => ({ method: "post", path: `/online-orders/${o.id}/decision`, body }), { invalidates: ["online-orders", "deliveries", "kds"] });
  const Icon = o.isDelivery ? Bike : ShoppingBag;
  return (
    <li className="flex flex-col rounded-2xl bg-card p-5 shadow-card ring-2 ring-marigold-400">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-semibold"><Icon className="size-4 text-primary" /> {o.isDelivery ? "Delivery" : "Pickup"}</p>
        <span className="text-sm text-muted-foreground">{timeAgo(o.createdAt)}</span>
      </div>
      <p className="mt-3 font-heading text-lg font-semibold">{o.contactName}</p>
      <a href={`tel:${o.contactPhone}`} className="mt-1 flex w-fit items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><Phone className="size-3.5" /> {o.contactPhone}</a>
      {o.address && <p className="mt-1 flex gap-2 text-sm text-muted-foreground"><MapPin className="mt-0.5 size-3.5 shrink-0" /> {o.address}{o.landmark && ` (${o.landmark})`}</p>}
      <ul className="mt-4 flex-1 space-y-1.5 border-t pt-4 text-sm">
        {o.summary.map((l, i) => <li key={i} className="flex gap-3"><span className="w-6 text-muted-foreground tabular-nums">{l.quantity}×</span><span className="flex-1">{l.name}</span><span className="tabular-nums">{money(l.lineTotal)}</span></li>)}
      </ul>
      {o.notes && <p className="mt-3 rounded-lg bg-accent px-3 py-2 text-sm text-accent-foreground">{o.notes}</p>}
      <p className="mt-4 flex justify-between border-t pt-3 font-semibold"><span>Total</span><span className="tabular-nums">{money(o.total)}</span></p>
      {declining ? (
        <form className="mt-4 space-y-2" onSubmit={(e) => { e.preventDefault(); decide.mutate({ accept: false, reason }); }}>
          <Input aria-label="Reason the guest will see" required minLength={2} maxLength={160} value={reason} onChange={(e) => setReason(e.target.value)} />
          <div className="flex gap-2">
            <Button type="button" variant="outline" className="flex-1" onClick={() => setDeclining(false)}>Back</Button>
            <Button type="submit" variant="destructive" className="flex-1" disabled={decide.isPending}>Decline order</Button>
          </div>
        </form>
      ) : (
        <div className="mt-4 flex gap-2">
          <Button variant="outline" size="lg" onClick={() => setDeclining(true)}>Decline</Button>
          <NativeSelect aria-label="Ready in" className="h-10 w-auto" value={ready} onChange={(e) => setReady(Number(e.target.value))}>
            {[...new Set([15, 20, 30, 45, 60, 90, prepMinutes])].sort((a, b) => a - b).map((m) => <option key={m} value={m}>{m} min</option>)}
          </NativeSelect>
          <Button size="lg" className="flex-1" disabled={decide.isPending} onClick={() => decide.mutate({ accept: true, readyMinutes: ready })}>Accept</Button>
        </div>
      )}
    </li>
  );
}
