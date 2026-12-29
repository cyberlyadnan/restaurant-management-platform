"use client";

import { AlertTriangle, Armchair, CalendarDays, CheckCircle2, ChevronRight, ClipboardList, Clock, PackageOpen, Scale, TicketPercent, Wallet, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { FloorCard, KitchenCard, More } from "@/components/dashboard/floor-and-kitchen";
import { HourlyPanel, TodayHero } from "@/components/dashboard/service-pulse";
import { BarList, ShareBar, TrendChart } from "@/components/kit/charts";
import { Async, Delta, PageHeader, Panel, Pill, Stat, StatStrip } from "@/components/kit/page";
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
      <div className="grid gap-5 xl:grid-cols-[1.15fr_1fr]">
        <TodayHero data={data} />
        <StatStrip className="lg:grid-cols-2">
          {withMoney ? (
            <>
              <Stat icon={CalendarDays} label="Same day last week" value={money(data.lastWeek.sales)}>
                <Delta now={data.today.sales} before={data.lastWeek.sales} label="today vs then, same time" />
              </Stat>
              <Stat icon={Armchair} label="On open tables" value={money(data.open.value)}>{count(data.open.orders)} orders not billed yet</Stat>
              <Stat icon={TicketPercent} label="Discounts given" value={money(data.discounts)}>
                {data.today.sales ? `${(((data.discounts ?? 0) / data.today.sales) * 100).toFixed(1)}% of sales` : "No sales yet"}
              </Stat>
              <Stat icon={Scale} label="Average bill" value={money(data.today.averageTicket)}>
                <Delta now={data.today.averageTicket} before={data.yesterday.averageTicket} label="vs yesterday" />
              </Stat>
            </>
          ) : (
            <>
              <Stat icon={ClipboardList} label="Open orders" value={count(data.open.orders)}>not billed yet</Stat>
              <Stat icon={CalendarDays} label="Same day last week" value={count(data.lastWeek.orders)}>orders by this time</Stat>
              <Stat icon={Armchair} label="Tables seated" value={count(data.tables.OCCUPIED ?? 0)}>right now</Stat>
              <Stat icon={Clock} label="Order to ready" value={data.prep.minutes === null ? "—" : `${data.prep.minutes.toFixed(0)} min`}>average today</Stat>
            </>
          )}
        </StatStrip>
      </div>

      <Attention data={data} can={can} />

      <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
        <HourlyPanel data={data} />
        <Panel title={withMoney ? "How guests paid" : "Kinds of order"} description="Bills settled today">
          {withMoney ? (
            <ShareBar format={money} rows={data.payments.map((p) => ({ key: p.method, label: humanize(p.method), value: p.amount }))} />
          ) : (
            <ShareBar format={count} rows={data.types.map((t) => ({ key: t.type, label: humanize(t.type), value: t.orders }))} />
          )}
        </Panel>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <FloorCard tables={data.tables} />
        <KitchenCard kitchen={data.kitchen} prep={data.prep} />
      </div>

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
    late > 0 && { href: "/kds", permission: "kds.manage", icon: Clock, text: `${plural(late, "kitchen ticket is", "kitchen tickets are")} running late`, note: "Waiting for more than 20 minutes" },
    longOpen > 0 && { href: "/tables", permission: "tables.manage", icon: Armchair, text: `${plural(longOpen, "order has", "orders have")} been open for over two hours`, note: "Settle the bill or clear the table" },
    lowStock > 0 && { href: "/inventory", permission: "inventory.manage", icon: PackageOpen, text: `${plural(lowStock, "ingredient is", "ingredients are")} below the reorder level`, note: "Order before the next service" },
    noShift && { href: "/pos", permission: "orders.create", icon: Wallet, text: "No cash shift is open", note: "Cash sales are not being counted against a drawer" },
  ].filter((item) => item !== false && can(item.permission)) as { href: string; icon: LucideIcon; text: string; note: string }[];

  if (items.length === 0) {
    return (
      <p className="flex items-center gap-3 rounded-2xl border bg-card px-5 py-4 text-sm shadow-card">
        <CheckCircle2 className="size-5 text-success" /> Nothing needs your attention right now.
      </p>
    );
  }
  return (
    <Panel title="Needs your attention" flush action={<Pill tone="warn"><AlertTriangle className="size-3.5" /> {items.length}</Pill>}>
      <ul className="grid border-t sm:grid-cols-2 [&>li]:border-b [&>li:last-child]:border-b-0 sm:[&>li:nth-child(odd)]:border-r sm:[&>li:nth-last-child(2):nth-child(odd)]:border-b-0">
        {items.map(({ href, icon: Icon, text, note }) => (
          <li key={text}>
            <Link href={href} className="group flex h-full items-center gap-3.5 px-5 py-3.5 text-sm outline-none hover:bg-muted/60 focus-visible:bg-muted">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-warning/12 text-warning"><Icon className="size-[1.15rem]" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{text}</span>
                <span className="block text-muted-foreground">{note}</span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
