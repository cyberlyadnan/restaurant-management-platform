"use client";

import { CalendarDays, ChevronDown, Droplets, Trash2 } from "lucide-react";
import { Async, Panel, Stat, StatStrip } from "@/components/kit/page";
import type { DateRange } from "@/components/kit/range";
import { DataTable } from "@/components/kit/table";
import { useBranchQuery } from "@/hooks/use-branch-api";
import { count, formatDateTime, money } from "@/lib/format";

interface Leaks {
  sales: number;
  total: number;
  percentOfSales: number;
  groups: { key: string; count: number; total: number; entries: { id: string; bill: string | null; at: string; staff: string | null; amount: number; percent?: number | null }[] }[];
  waste: { total: number; entries: { name: string; amount: number }[] };
  staff: { name: string; discounts: number; cancelled: number; refunds: number; cash: number; total: number }[];
}

const GROUPS: Record<string, { label: string; hint: string }> = {
  discounts: { label: "Discounts given by hand", hint: "Coupons and points are not counted." },
  cancelled: { label: "Cancelled after the kitchen had it", hint: "Food that may have been made and not paid for." },
  refunds: { label: "Refunds", hint: "Money handed back after payment." },
  cash: { label: "Cash short at shift close", hint: "Counted cash below what the bills say." },
};

export function LeakGuard({ range }: { range: DateRange }) {
  const query = useBranchQuery<Leaks>("insights", "/insights/leaks", { params: { ...range } });
  return (
    <Async query={query} rows={8}>
      {(data) => (
        <div className="space-y-5">
          <StatStrip className="lg:grid-cols-3">
            <Stat icon={Droplets} label="Possible leakage" value={money(data.total)}>{count(data.percentOfSales)}% of {money(data.sales)} sales</Stat>
            <Stat icon={Trash2} label="Stock wasted" value={money(data.waste.total)}>{data.waste.entries[0] ? `Mostly ${data.waste.entries[0].name}` : "Nothing recorded"}</Stat>
            <Stat icon={CalendarDays} label="A year at this rate" value={money(yearly(data.total, range))} className="max-lg:col-span-2">If nothing changes</Stat>
          </StatStrip>
          <div className="grid items-start gap-5 xl:grid-cols-[1fr_1fr]">
            <Panel title="Where to look" description="Each line is worth a question, not a verdict." flush>
              <ul className="divide-y border-t">
                {data.groups.map((group) => (
                  <li key={group.key}>
                    <details className="group">
                      <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4 hover:bg-muted/60 [&::-webkit-details-marker]:hidden">
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium">{GROUPS[group.key]?.label ?? group.key}</span>
                          <span className="block text-xs text-muted-foreground">{GROUPS[group.key]?.hint}</span>
                        </span>
                        <span className="text-right">
                          <span className="block font-semibold tabular-nums">{money(group.total)}</span>
                          <span className="block text-xs text-muted-foreground">{group.count} times</span>
                        </span>
                        <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
                      </summary>
                      <ul className="space-y-2 bg-muted/40 px-5 py-3 text-sm">
                        {group.entries.map((e) => (
                          <li key={e.id} className="flex justify-between gap-3">
                            <span className="min-w-0">
                              {e.staff ?? "Unknown"}{" "}
                              <span className="text-muted-foreground">{e.bill && `on #${e.bill.split("-").pop()}, `}{formatDateTime(e.at)}</span>
                            </span>
                            <span className="shrink-0 tabular-nums">{money(e.amount)}{e.percent ? ` (${count(e.percent)}%)` : ""}</span>
                          </li>
                        ))}
                        {group.entries.length === 0 && <li className="text-muted-foreground">Nothing in this period.</li>}
                      </ul>
                    </details>
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel title="By person" flush>
              <DataTable
                rows={data.staff}
                rowKey={(s) => s.name}
                initialSort={{ key: "total", desc: true }}
                empty="Nothing to show for this period."
                columns={[
                  { key: "name", header: "Name", cell: (s) => <span className="font-medium">{s.name}</span> },
                  { key: "discounts", header: "Discounts", align: "right", sort: (s) => s.discounts, cell: (s) => money(s.discounts) },
                  { key: "cancelled", header: "Cancelled", align: "right", from: "sm", sort: (s) => s.cancelled, cell: (s) => money(s.cancelled) },
                  { key: "refunds", header: "Refunds", align: "right", from: "sm", sort: (s) => s.refunds, cell: (s) => money(s.refunds) },
                  { key: "cash", header: "Cash short", align: "right", from: "md", sort: (s) => s.cash, cell: (s) => money(s.cash) },
                  { key: "total", header: "Total", align: "right", sort: (s) => s.total, cell: (s) => <span className="font-medium">{money(s.total)}</span> },
                ]}
              />
            </Panel>
          </div>
        </div>
      )}
    </Async>
  );
}

function yearly(total: number, { from, to }: DateRange): number {
  const days = Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1;
  return (total / days) * 365;
}
