"use client";

import { ColumnChart, hourLabel } from "@/components/kit/charts";
import { HeroCard, HeroFigures } from "@/components/kit/hero";
import { Panel } from "@/components/kit/page";
import type { DashboardOverview } from "@/hooks/use-dashboard";
import { count, money, moneyShort } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Today's running total, measured against the whole of yesterday. */
export function TodayHero({ data, className }: { data: DashboardOverview; className?: string }) {
  const withMoney = data.today.sales !== null;
  const format = withMoney ? money : (n: number) => `${count(n)} orders`;
  const total = withMoney ? data.today.sales! : data.today.orders;
  const same = withMoney ? data.yesterday.sales! : data.yesterday.orders;
  const wholeYesterday = data.hours.reduce((sum, h) => sum + (withMoney ? (h.salesYesterday ?? 0) : h.ordersYesterday), 0);
  const gap = total - same;
  const share = wholeYesterday > 0 ? total / wholeYesterday : undefined;

  return (
    <HeroCard
      className={className}
      label={withMoney ? "Sales so far today" : "Orders so far today"}
      value={withMoney ? money(total) : count(total)}
      note={
        same === 0 && total === 0 ? (
          "The first bill of the day will show here."
        ) : same === 0 ? (
          "Nothing was billed by this time yesterday."
        ) : gap === 0 ? (
          "Level with yesterday at this time."
        ) : (
          <>
            <span className={cn("font-semibold", gap > 0 ? "text-emerald-300" : "text-sidebar-primary")}>
              {format(Math.abs(gap))} {gap > 0 ? "ahead of" : "behind"}
            </span>{" "}
            yesterday at this time.
          </>
        )
      }
      progress={share}
      progressLabel={share === undefined ? undefined : share >= 1 ? `Past yesterday's full day of ${format(wholeYesterday)}` : `${Math.round(share * 100)}% of yesterday's full day, ${format(wholeYesterday)}`}
    >
      <HeroFigures
        items={[
          { label: "Bills", value: count(data.today.orders) },
          { label: "Guests", value: count(data.today.guests) },
          { label: "Open now", value: count(data.open.orders) },
        ]}
      />
    </HeroCard>
  );
}

/** Today beside yesterday, over the hours the restaurant actually trades. */
export function HourlyPanel({ data, className }: { data: DashboardOverview; className?: string }) {
  const withMoney = data.today.sales !== null;
  const rows = data.hours.map((h) => ({ hour: h.hour, today: withMoney ? (h.sales ?? 0) : h.orders, yesterday: withMoney ? (h.salesYesterday ?? 0) : h.ordersYesterday }));
  const busy = rows.filter((r) => r.today > 0 || r.yesterday > 0).map((r) => r.hour);
  const shown = rows.filter((r) => r.hour >= Math.min(...busy, 11) && r.hour <= Math.max(...busy, 22));
  return (
    <Panel title="Hour by hour" description="Today beside yesterday" className={className}>
      {busy.length === 0 ? (
        <p className="flex h-56 items-center justify-center rounded-xl bg-muted px-6 text-center text-sm text-muted-foreground">Bills from today and yesterday will be drawn here.</p>
      ) : (
        <ColumnChart
          title={withMoney ? "Sales by hour" : "Orders by hour"}
          data={shown}
          x="hour"
          height={230}
          series={[{ key: "yesterday", label: "Yesterday", muted: true }, { key: "today", label: "Today" }]}
          format={withMoney ? money : count}
          formatAxis={withMoney ? moneyShort : count}
          labelFormat={(h) => hourLabel(Number(h))}
        />
      )}
    </Panel>
  );
}
