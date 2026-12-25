"use client";

import { AlertTriangle, CheckCircle2, ChevronRight } from "lucide-react";
import Link from "next/link";
import { FloorCard, KitchenCard, More } from "@/components/dashboard/floor-and-kitchen";
import { ServicePulse } from "@/components/dashboard/service-pulse";
import { BarList, ShareBar, TrendChart } from "@/components/kit/charts";
import { Async, Delta, PageHeader, Panel, Stat, StatStrip } from "@/components/kit/page";
import { DataTable } from "@/components/kit/table";
import { OrderStatus } from "@/components/orders/order-status";
import { useCurrentUser } from "@/hooks/use-auth";
import { useDashboard, type DashboardOverview } from "@/hooks/use-dashboard";
import { count, dayLabel, humanize, money, moneyShort, timeAgo } from "@/lib/format";

function greeting(hour: number) {
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

export default function DashboardPage() {
  const query = useDashboard();
  const user = useCurrentUser().data?.user;
  const now = new Date();

  return (
    <>
      <PageHeader
        title={`${greeting(now.getHours())}, ${user?.name.split(" ")[0] ?? ""}`}
        description={now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
      />
      <Async query={query} rows={8}>
        {(data) => <Overview data={data} can={(p) => !!user?.permissions.includes(p)} />}
      </Async>
    </>
  );
}

function Overview({ data, can }: { data: DashboardOverview; can: (permission: string) => boolean }) {
  const withMoney = data.today.sales !== null;
  return (
    <div className="space-y-5">
      <ServicePulse data={data} />
      <Attention data={data} can={can} />

      <div className="grid gap-5 lg:grid-cols-3">
        <FloorCard tables={data.tables} />
        <KitchenCard kitchen={data.kitchen} prep={data.prep} />
        <Panel title={withMoney ? "How guests paid" : "Kinds of order"}>
          {withMoney ? (
            <ShareBar format={money} rows={data.payments.map((p) => ({ key: p.method, label: humanize(p.method), value: p.amount }))} />
          ) : (
            <ShareBar format={count} rows={data.types.map((t) => ({ key: t.type, label: humanize(t.type), value: t.orders }))} />
          )}
        </Panel>
      </div>

      {withMoney && (
        <StatStrip>
          <Stat label="Same day last week" value={money(data.lastWeek.sales)}>
            <Delta now={data.today.sales} before={data.lastWeek.sales} label="today vs then, same time" />
          </Stat>
          <Stat label="On open tables" value={money(data.open.value)}>{count(data.open.orders)} orders not billed yet</Stat>
          <Stat label="Discounts given" value={money(data.discounts)}>
            {data.today.sales ? `${(((data.discounts ?? 0) / data.today.sales) * 100).toFixed(1)}% of sales` : "No sales yet"}
          </Stat>
          <Stat label="Average bill" value={money(data.today.averageTicket)}>
            <Delta now={data.today.averageTicket} before={data.yesterday.averageTicket} label="vs yesterday" />
          </Stat>
        </StatStrip>
      )}

      <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
        <Panel title="Last 14 days" action={can("reports.access") ? <More href="/reports">Full report</More> : undefined}>
          <TrendChart
            title={withMoney ? "Sales per day" : "Orders per day"}
            data={data.trend}
            x="day"
            series={[withMoney ? { key: "revenue", label: "Sales" } : { key: "orders", label: "Orders" }]}
            format={withMoney ? money : count}
            formatAxis={withMoney ? moneyShort : count}
            labelFormat={dayLabel}
          />
        </Panel>
        <Panel title="Selling today">
          {data.topItems.length === 0 ? (
            <p className="text-sm text-muted-foreground">Dishes appear here as bills are settled.</p>
          ) : (
            <BarList format={(n) => `${n} sold`} rows={[...data.topItems].sort((a, b) => b.quantity - a.quantity).map((i) => ({ key: i.id, label: i.name, value: i.quantity }))} />
          )}
        </Panel>
      </div>

      <Panel title="Latest orders" flush action={can("sales.view") ? <More href="/orders">All orders</More> : undefined}>
        <DataTable
          rows={data.recentOrders}
          rowKey={(o) => o.id}
          empty="No orders yet today."
          columns={[
            { key: "number", header: "Order", cell: (o) => <span className="font-medium">#{o.orderNumber.split("-").pop()}</span> },
            { key: "where", header: "For", cell: (o) => (o.table ? o.table.name || `Table ${o.table.number}` : humanize(o.type)) },
            { key: "items", header: "Items", align: "right", from: "sm", cell: (o) => o.items },
            { key: "when", header: "Started", from: "md", cell: (o) => <span className="text-muted-foreground">{timeAgo(o.createdAt)}</span> },
            { key: "status", header: "Status", cell: (o) => <OrderStatus status={o.status} /> },
            ...(withMoney ? [{ key: "total", header: "Total", align: "right" as const, cell: (o: DashboardOverview["recentOrders"][number]) => money(o.total) }] : []),
          ]}
        />
      </Panel>
    </div>
  );
}

function Attention({ data, can }: { data: DashboardOverview; can: (permission: string) => boolean }) {
  const { late, longOpen, lowStock, noShift } = data.alerts;
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const items = [
    late > 0 && { href: "/kds", permission: "kds.manage", text: `${plural(late, "kitchen ticket is", "kitchen tickets are")} running late` },
    longOpen > 0 && { href: "/tables", permission: "tables.manage", text: `${plural(longOpen, "order has", "orders have")} been open for over two hours` },
    lowStock > 0 && { href: "/inventory", permission: "inventory.manage", text: `${plural(lowStock, "ingredient is", "ingredients are")} below the reorder level` },
    noShift && { href: "/pos", permission: "orders.create", text: "No cash shift is open, so cash sales are not being counted against a drawer" },
  ].filter((item) => item !== false && can(item.permission)) as { href: string; text: string }[];

  if (items.length === 0) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <CheckCircle2 className="size-4 text-success" /> Nothing needs your attention right now.
      </p>
    );
  }
  return (
    <ul className="grid gap-2 sm:grid-cols-2" aria-label="Needs attention">
      {items.map((item) => (
        <li key={item.text}>
          <Link
            href={item.href}
            className="flex h-full items-center gap-3 rounded-xl bg-card px-4 py-3 text-sm ring-1 ring-warning/40 hover:bg-warning/5"
          >
            <AlertTriangle className="size-4 shrink-0 text-warning" />
            <span className="flex-1">{item.text}</span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
