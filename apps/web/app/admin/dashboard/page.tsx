"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { shortDate, StatusPill } from "@/components/admin/shared";
import { BarList, ColumnChart } from "@/components/kit/charts";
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
      <PageHeader title="Overview" description="Every restaurant on RestroPulse, and what they pay.">
        <Link href="/admin/restaurants?new=1" className={buttonVariants()}>Add a restaurant</Link>
      </PageHeader>
      <Async query={query}>
        {(s) => {
          const todo = [
            s.pendingUpgrades > 0 && { href: "/admin/subscriptions", text: `${s.pendingUpgrades} ${s.pendingUpgrades === 1 ? "upgrade is" : "upgrades are"} waiting for your approval` },
            s.expiringIn7Days > 0 && { href: "/admin/subscriptions", text: `${s.expiringIn7Days} ${s.expiringIn7Days === 1 ? "plan ends" : "plans end"} within a week` },
            s.openTickets > 0 && { href: "/admin/support", text: `${s.openTickets} open support ${s.openTickets === 1 ? "question" : "questions"}` },
          ].filter((t) => !!t);
          return (
            <div className="space-y-5">
              {todo.length > 0 && (
                <ul className="divide-y divide-warning/20 rounded-2xl bg-warning/12 px-5 text-sm">
                  {todo.map((t) => <li key={t.text}><Link href={t.href} className="flex justify-between py-3 font-medium hover:underline">{t.text}<span aria-hidden>→</span></Link></li>)}
                </ul>
              )}
              <StatStrip>
                <Stat label="Monthly recurring" value={money(s.monthlyRecurringRevenue)}>yearly plans counted per month</Stat>
                <Stat label="Collected so far" value={money(s.totalRevenue)} />
                <Stat label="Restaurants" value={count(s.totalRestaurants)}>{s.activeRestaurants} active, {s.trialRestaurants} on trial</Stat>
                <Stat label="Lapsed" value={count(s.expiredRestaurants + s.suspendedRestaurants)}>{s.expiredRestaurants} expired, {s.suspendedRestaurants} suspended</Stat>
              </StatStrip>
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
