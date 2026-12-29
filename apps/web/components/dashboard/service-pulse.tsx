"use client";

import type { DashboardOverview } from "@/hooks/use-dashboard";
import { count, money } from "@/lib/format";
import { hourLabel } from "@/components/kit/charts";
import { cn } from "@/lib/utils";

/** Today against yesterday, hour by hour, with the running total up front. */
export function ServicePulse({ data }: { data: DashboardOverview }) {
  const withMoney = data.today.sales !== null;
  const now = new Date(data.asOf).getHours();
  const value = (h: DashboardOverview["hours"][number]) => (withMoney ? (h.sales ?? 0) : h.orders);
  const before = (h: DashboardOverview["hours"][number]) => (withMoney ? (h.salesYesterday ?? 0) : h.ordersYesterday);
  const format = withMoney ? money : (n: number) => `${count(n)} orders`;

  const busy = data.hours.filter((h) => value(h) > 0 || before(h) > 0).map((h) => h.hour);
  const from = Math.min(...busy, now, 11);
  const to = Math.max(...busy, now, 22);
  const hours = data.hours.filter((h) => h.hour >= from && h.hour <= to);
  const max = Math.max(...hours.flatMap((h) => [value(h), before(h)]), 1);

  const total = withMoney ? data.today.sales! : data.today.orders;
  const same = withMoney ? data.yesterday.sales! : data.yesterday.orders;
  const gap = total - same;

  return (
    <section className="relative overflow-hidden rounded-2xl bg-[radial-gradient(90%_80%_at_100%_0%,color-mix(in_oklab,var(--sidebar-primary)_18%,transparent),transparent),linear-gradient(135deg,var(--sidebar)_0%,var(--sidebar-deep)_100%)] text-sidebar-foreground shadow-md ring-1 ring-sidebar-border">
      <div className="grid gap-8 p-5 sm:p-7 lg:grid-cols-[minmax(15rem,1fr)_2.2fr] lg:items-end">
        <div>
          <p className="text-sm">{withMoney ? "Sales so far today" : "Orders so far today"}</p>
          <p className="mt-1 font-heading text-[2.75rem] leading-none font-semibold tracking-tight text-white sm:text-5xl">
            {withMoney ? money(total) : count(total)}
          </p>
          <p className="mt-3 text-sm">
            {same === 0 && total === 0 ? (
              "The first bill of the day will show here."
            ) : gap === 0 ? (
              "Level with yesterday at this time."
            ) : (
              <>
                <span className={cn("font-semibold", gap > 0 ? "text-emerald-300" : "text-sidebar-primary")}>
                  {format(Math.abs(gap))} {gap > 0 ? "ahead of" : "behind"}
                </span>{" "}
                yesterday at this time.
              </>
            )}
          </p>
          <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-sidebar-border pt-4 text-sm">
            <Figure label="Bills" value={count(data.today.orders)} />
            <Figure label="Guests" value={count(data.today.guests)} />
            <Figure label={withMoney ? "Average bill" : "Open orders"} value={withMoney ? money(data.today.averageTicket) : count(data.open.orders)} />
          </dl>
        </div>
        <div className="min-w-0">
          <ul className="mb-3 flex justify-end gap-4 text-xs">
            <li className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-sidebar-primary" /> Today</li>
            <li className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-sidebar-foreground/30" /> Yesterday</li>
          </ul>
          <ol className="flex h-40 items-end gap-1 sm:gap-1.5 lg:h-44" aria-label="By hour, today and yesterday">
            {hours.map((h) => (
              <li key={h.hour} className="group relative flex h-full min-w-0 flex-1 flex-col justify-end">
                <div className="flex h-full items-end gap-0.5">
                  <span className="flex-1 rounded-t-[3px] bg-sidebar-foreground/25" style={{ height: `${(before(h) / max) * 100}%` }} />
                  <span className="flex-1 rounded-t-[3px] bg-sidebar-primary" style={{ height: `${(value(h) / max) * 100}%` }} />
                </div>
                <span
                  className={cn(
                    "mt-2 h-4 text-center text-[0.68rem] whitespace-nowrap",
                    h.hour === now ? "font-semibold text-white" : (h.hour - from) % 2 === 1 && "max-sm:invisible",
                  )}
                >
                  {hourLabel(h.hour)}
                </span>
                <span
                  role="tooltip"
                  className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded-lg bg-white px-2.5 py-1.5 text-xs whitespace-nowrap text-[#0f172a] shadow-lg group-hover:block"
                >
                  <b>{format(value(h))}</b> today, {format(before(h))} yesterday
                </span>
                <span className="sr-only">
                  {format(value(h))} today, {format(before(h))} yesterday
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs">{label}</dt>
      <dd className="mt-0.5 font-heading text-lg font-semibold text-white">{value}</dd>
    </div>
  );
}
