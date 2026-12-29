"use client";

import { BRAND } from "@/lib/brand";
import { ArrowUpCircle, CalendarClock, ChevronRight, CircleAlert, IndianRupee, LifeBuoy, Store } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { shortDate, StatusPill } from "@/components/admin/shared";
import { BarList, ColumnChart } from "@/components/kit/charts";
import { HeroCard, HeroFigures } from "@/components/kit/hero";
import { Async, PageHeader, Panel, Stat, StatStrip } from "@/components/kit/page";
import { DataTable } from "@/components/kit/table";
import { buttonVariants } from "@/components/ui/button";
import { usePlatformDashboard } from "@/hooks/use-platform";
import { count, money, moneyShort } from "@/lib/format";

export default function AdminOverviewPage() {
  const query = usePlatformDashboard();
  const router = useRouter();
  return (
    <>
      <PageHeader title="Overview" description={`Every restaurant on ${BRAND}, and what they pay.`}>
        <Link href="/admin/restaurants?new=1" className={buttonVariants()}>Add a restaurant</Link>
      </PageHeader>
      <Async query={query}>
        {(s) => {
          const todo = [
            s.pendingUpgrades > 0 && { href: "/admin/subscriptions", icon: ArrowUpCircle, text: `${s.pendingUpgrades} ${s.pendingUpgrades === 1 ? "upgrade is" : "upgrades are"} waiting for your approval` },
            s.expiringIn7Days > 0 && { href: "/admin/subscriptions", icon: CalendarClock, text: `${s.expiringIn7Days} ${s.expiringIn7Days === 1 ? "plan ends" : "plans end"} within a week` },
            s.openTickets > 0 && { href: "/admin/support", icon: LifeBuoy, text: `${s.openTickets} open support ${s.openTickets === 1 ? "question" : "questions"}` },
          ].filter((t) => !!t);
          return (
            <div className="space-y-5">
              <div className="grid gap-5 xl:grid-cols-[1.15fr_1fr]">
                <HeroCard label="Monthly recurring income" value={money(s.monthlyRecurringRevenue)} note="Yearly plans are counted per month.">
                  <HeroFigures items={[{ label: "Active", value: count(s.activeRestaurants) }, { label: "On trial", value: count(s.trialRestaurants) }, { label: "Lapsed", value: count(s.expiredRestaurants + s.suspendedRestaurants) }]} />
                </HeroCard>
                <StatStrip className="lg:grid-cols-2">
                  <Stat icon={IndianRupee} label="Collected so far" value={money(s.totalRevenue)}>all subscription payments</Stat>
                  <Stat icon={Store} label="Restaurants" value={count(s.totalRestaurants)}>on {BRAND}</Stat>
                  <Stat icon={CalendarClock} label="Ending this week" value={count(s.expiringIn7Days)}>plans to renew</Stat>
                  <Stat icon={CircleAlert} label="Lapsed" value={count(s.expiredRestaurants + s.suspendedRestaurants)}>{s.expiredRestaurants} expired, {s.suspendedRestaurants} suspended</Stat>
                </StatStrip>
              </div>
              {todo.length > 0 && (
                <Panel title="Waiting for you" flush>
                  <ul className="divide-y border-t text-sm">
                    {todo.map(({ href, icon: Icon, text }) => (
                      <li key={text}>
                        <Link href={href} className="group flex items-center gap-3.5 px-5 py-3.5 font-medium outline-none hover:bg-muted/60 focus-visible:bg-muted">
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-warning/12 text-warning"><Icon className="size-[1.15rem]" /></span>
                          <span className="min-w-0 flex-1">{text}</span>
                          <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </Panel>
              )}
              <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
                <Panel title="Collected by month"><ColumnChart data={s.monthlyRevenue} x="month" title="Collected by month" series={[{ key: "revenue", label: "Collected" }]} format={money} formatAxis={moneyShort} /></Panel>
                <Panel title="Who is on which plan"><BarList rows={s.planDistribution.map((p) => ({ key: p.planName, label: p.planName, value: p.count }))} format={count} /></Panel>
              </div>
              <Panel flush title="Newest restaurants">
                <DataTable
                  rows={s.recentRestaurants}
                  rowKey={(r) => r.id}
                  onRowClick={(r) => router.push(`/admin/restaurants/${r.id}`)}
                  columns={[
                    { key: "name", header: "Restaurant", cell: (r) => <span className="font-medium">{r.name}</span> },
                    { key: "owner", header: "Owner", from: "sm", cell: (r) => <span className="text-muted-foreground">{r.ownerEmail ?? "—"}</span> },
                    { key: "plan", header: "Plan", cell: (r) => r.planName ?? "None" },
                    { key: "status", header: "Status", cell: (r) => <StatusPill status={r.status} /> },
                    { key: "joined", header: "Joined", from: "md", align: "right", cell: (r) => shortDate(r.createdAt) },
                  ]}
                />
              </Panel>
            </div>
          );
        }}
      </Async>
    </>
  );
}
