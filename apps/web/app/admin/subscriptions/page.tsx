"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { daysUntil, shortDate, StatusPill } from "@/components/admin/shared";
import { SubscriptionActions } from "@/components/admin/subscription-actions";
import { Segmented } from "@/components/kit/form";
import { Async, PageHeader, Panel } from "@/components/kit/page";
import { DataTable } from "@/components/kit/table";
import { usePlatformQuery, type AdminSubscription } from "@/hooks/use-platform";
import { humanize, money } from "@/lib/format";

const VIEWS = {
  waiting: (s: AdminSubscription) => s.status === "PENDING_PAYMENT",
  ending: (s: AdminSubscription) => ["ACTIVE", "TRIAL"].includes(s.status) && daysUntil(s.endDate) <= 30,
  running: (s: AdminSubscription) => ["ACTIVE", "TRIAL"].includes(s.status),
  all: () => true,
};
type View = keyof typeof VIEWS;

export default function SubscriptionsPage() {
  const router = useRouter();
  const query = usePlatformQuery<AdminSubscription[]>("subscriptions");
  const [picked, setPicked] = useState<View | null>(null);
  const rows = query.data ?? [];
  const view = picked ?? (rows.some(VIEWS.waiting) ? "waiting" : "running");
  const label = (text: string, key: View) => `${text} (${rows.filter(VIEWS[key]).length})`;
  return (
    <>
      <PageHeader title="Subscriptions" description="Approve upgrades once the money is in, and catch plans before they lapse." />
      <Segmented
        className="mb-4"
        label="Show"
        value={view}
        onChange={setPicked}
        options={[{ value: "waiting", label: label("Awaiting payment", "waiting") }, { value: "ending", label: label("Ending in 30 days", "ending") }, { value: "running", label: label("Running", "running") }, { value: "all", label: "All" }]}
      />
      <Panel flush>
        <Async query={query}>
          {(all) => (
            <DataTable<AdminSubscription>
              rows={all.filter(VIEWS[view])}
              rowKey={(s) => s.id}
              onRowClick={(s) => router.push(`/admin/restaurants/${s.restaurantId}`)}
              empty={view === "waiting" ? "No upgrades are waiting." : "Nothing here."}
              columns={[
                { key: "name", header: "Restaurant", sort: (s) => s.restaurant?.name ?? "", cell: (s) => <span className="font-medium">{s.restaurant?.name}</span> },
                { key: "plan", header: "Plan", cell: (s) => <>{s.plan.name}<span className="block text-xs text-muted-foreground">{humanize(s.billingPeriod)}</span></> },
                { key: "status", header: "Status", cell: (s) => <StatusPill status={s.status} /> },
                { key: "ends", header: "Ends", from: "sm", sort: (s) => s.endDate, cell: (s) => (s.status === "PENDING_PAYMENT" ? "—" : shortDate(s.endDate)) },
                { key: "amount", header: "Amount", from: "md", align: "right", sort: (s) => Number(s.amount), cell: (s) => money(Number(s.amount)) },
                { key: "actions", header: "", align: "right", cell: (s) => <SubscriptionActions subscription={s} /> },
              ]}
            />
          )}
        </Async>
      </Panel>
    </>
  );
}
