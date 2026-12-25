"use client";

import { DELIVERY_CHANNELS } from "@nodedr-restaurant/types";
import { MapPin, Phone, Plus, Tv } from "lucide-react";
import Link from "next/link";
import { FeatureGate } from "@/components/kit/feature-gate";
import { NativeSelect } from "@/components/kit/form";
import { Async, PageHeader, Pill } from "@/components/kit/page";
import { Button, buttonVariants } from "@/components/ui/button";
import { useBranchMutation, useBranchQuery } from "@/hooks/use-branch-api";
import { useEntitlements } from "@/hooks/use-entitlements";
import { humanize, money, timeAgo } from "@/lib/format";

type Status = "PENDING" | "ASSIGNED" | "PICKED_UP" | "DELIVERED" | "FAILED";
interface Delivery {
  id: string;
  channel: (typeof DELIVERY_CHANNELS)[number];
  channelRef: string | null;
  contactName: string;
  contactPhone: string;
  address: string;
  landmark: string | null;
  status: Status;
  riderId: string | null;
  createdAt: string;
  pickedUpAt: string | null;
  deliveredAt: string | null;
  rider: { id: string; name: string } | null;
  order: { orderNumber: string; totalAmount: number; status: string; items: { nameSnapshot: string; quantity: number }[] };
  kitchenReady: boolean;
}
interface Board { riders: { id: string; name: string; phone: string | null }[]; deliveries: Delivery[] }

const COLUMNS: { status: Status[]; title: string; empty: string }[] = [
  { status: ["PENDING"], title: "Needs a rider", empty: "Every order has a rider." },
  { status: ["ASSIGNED"], title: "Waiting for pickup", empty: "Nothing waiting at the counter." },
  { status: ["PICKED_UP"], title: "On the way", empty: "No rider is out." },
  { status: ["DELIVERED", "FAILED"], title: "Finished today", empty: "Nothing delivered yet." },
];

export default function DeliveryPage() {
  return (
    <FeatureGate feature="delivery">
      <DeliveryBoard />
    </FeatureGate>
  );
}

function DeliveryBoard() {
  const { has } = useEntitlements();
  const query = useBranchQuery<Board>("deliveries", "/deliveries", { refetchInterval: 15_000 });
  const display = useBranchMutation<void, { path: string }>(() => ({ method: "post", path: "/order-display/link", body: { renew: false } }));
  return (
    <>
      <PageHeader title="Delivery" description="Phone, website, Zomato and Swiggy orders on one board.">
        {has("order_display") && (
          <Button
            variant="outline"
            onClick={async () => {
              const tab = window.open("", "_blank");
              const link = await display.mutateAsync().catch(() => null);
              if (link && tab) tab.location.href = link.path;
              else tab?.close();
            }}
          >
            <Tv /> Pickup screen for TV
          </Button>
        )}
        <Link href="/pos" className={buttonVariants()}><Plus /> New delivery</Link>
      </PageHeader>
      <Async query={query} rows={6}>
        {(data) => (
          <div className="scroll-slim -mx-4 grid auto-cols-[minmax(17.5rem,1fr)] grid-flow-col gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6">
            {COLUMNS.map((column) => {
              const cards = data.deliveries.filter((d) => column.status.includes(d.status));
              return (
                <section key={column.title} aria-label={column.title}>
                  <h2 className="mb-3 flex justify-between px-1 text-sm font-semibold">{column.title} <span className="text-muted-foreground tabular-nums">{cards.length}</span></h2>
                  <ul className="space-y-3">
                    {cards.map((d) => <DeliveryCard key={d.id} delivery={d} riders={data.riders} />)}
                    {cards.length === 0 && <li className="rounded-2xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">{column.empty}</li>}
                  </ul>
                </section>
              );
            })}
          </div>
        )}
      </Async>
    </>
  );
}

function DeliveryCard({ delivery: d, riders }: { delivery: Delivery; riders: Board["riders"] }) {
  const update = useBranchMutation<{ riderId?: string | null; status?: Status }>((body) => ({ method: "patch", path: `/deliveries/${d.id}`, body }), { invalidates: ["deliveries"] });
  const finished = d.status === "DELIVERED" || d.status === "FAILED";
  const collect = d.order.status !== "PAID" && !finished;
  return (
    <li className="rounded-2xl bg-card p-4 text-sm shadow-card ring-1 ring-border">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold">#{d.order.orderNumber.split("-").pop()} <span className="font-normal text-muted-foreground">{d.channel === "DIRECT" ? "Direct" : humanize(d.channel)}{d.channelRef && ` ${d.channelRef}`}</span></span>
        {d.status === "FAILED" ? <Pill tone="bad">Not delivered</Pill> : d.status === "DELIVERED" ? <Pill tone="good">Delivered</Pill> : <Pill tone={d.kitchenReady ? "good" : "warn"}>{d.kitchenReady ? "Food ready" : "Cooking"}</Pill>}
      </div>
      <p className="mt-2 font-medium">{d.contactName}</p>
      <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(d.address)}`} target="_blank" rel="noreferrer" className="mt-1 flex gap-2 text-muted-foreground hover:text-foreground">
        <MapPin className="mt-0.5 size-3.5 shrink-0" /> <span>{d.address}{d.landmark && ` (${d.landmark})`}</span>
      </a>
      <a href={`tel:${d.contactPhone}`} className="mt-1 flex items-center gap-2 text-muted-foreground hover:text-foreground"><Phone className="size-3.5 shrink-0" /> {d.contactPhone}</a>
      <p className="mt-2">{d.order.items.map((i) => `${i.quantity}× ${i.nameSnapshot}`).join(", ")}</p>
      <div className="mt-3 flex items-center justify-between border-t pt-3">
        <span className="font-semibold tabular-nums">{money(Number(d.order.totalAmount))}</span>
        <span className="text-xs text-muted-foreground">{collect ? "Collect payment" : d.order.status === "PAID" ? "Paid" : ""}, {timeAgo(d.deliveredAt ?? d.pickedUpAt ?? d.createdAt)}</span>
      </div>
      {!finished && (
        <div className="mt-3 flex gap-2">
          {d.status === "PICKED_UP" ? (
            <>
              <p className="flex-1 self-center truncate text-muted-foreground">With {d.rider?.name}</p>
              <Button size="sm" variant="ghost" disabled={update.isPending} onClick={() => confirm("Mark this order as not delivered?") && update.mutate({ status: "FAILED" })}>Failed</Button>
              <Button size="sm" disabled={update.isPending} onClick={() => update.mutate({ status: "DELIVERED" })}>Delivered</Button>
            </>
          ) : (
            <>
              <NativeSelect aria-label={`Rider for ${d.contactName}`} className="h-8 flex-1" value={d.riderId ?? ""} disabled={update.isPending} onChange={(e) => update.mutate(e.target.value ? { riderId: e.target.value } : { status: "PENDING", riderId: null })}>
                <option value="">{riders.length ? "Choose a rider" : "No riders yet"}</option>
                {riders.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </NativeSelect>
              {d.status === "ASSIGNED" && <Button size="sm" disabled={update.isPending} onClick={() => update.mutate({ status: "PICKED_UP" })}>Picked up</Button>}
            </>
          )}
        </div>
      )}
      {d.status === "FAILED" && <Button size="sm" variant="outline" className="mt-3" onClick={() => update.mutate({ status: "PENDING" })}>Try again</Button>}
    </li>
  );
}
