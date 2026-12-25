"use client";

import { Printer, Telescope } from "lucide-react";
import { ColumnChart } from "@/components/kit/charts";
import { Async, EmptyState, Panel } from "@/components/kit/page";
import { DataTable } from "@/components/kit/table";
import { Button } from "@/components/ui/button";
import { useBranchQuery } from "@/hooks/use-branch-api";
import { count, dayLabel, money, moneyShort } from "@/lib/format";

interface ForecastData {
  ready: boolean;
  historyDays: number;
  days: { day: string; weekday: number; samples: number; expected: number }[];
  dishes: { id: string; name: string; tomorrow: number; week: number }[];
  shortages: { id: string; name: string; unit: string; stock: number; needed: number; short: number; cost: number | null }[];
}

export function Forecast() {
  const query = useBranchQuery<ForecastData>("insights", "/insights/forecast");
  return (
    <Async query={query} rows={8}>
      {(data) =>
        !data.ready ? (
          <Panel>
            <EmptyState icon={Telescope} title="Not enough history yet">
              The forecast averages the same weekday over past weeks. It starts after two weeks of sales; you have {data.historyDays} days.
            </EmptyState>
          </Panel>
        ) : (
          <div className="space-y-5">
            <Panel
              title={`About ${money(data.days.reduce((s, d) => s + d.expected, 0))} expected over the next 7 days`}
              description="Averaged from the same weekday in recent weeks. Festivals and weather are not included."
              action={<Button variant="outline" className="print:hidden" onClick={() => window.print()}><Printer /> Print prep list</Button>}
            >
              <ColumnChart title="Expected sales" data={data.days} x="day" series={[{ key: "expected", label: "Expected sales" }]} format={money} formatAxis={moneyShort} labelFormat={(d) => dayLabel(d, true)} height={220} />
            </Panel>
            <div className="grid items-start gap-5 lg:grid-cols-2">
              <Panel title="Prep list" description="Portions to have ready." flush>
                <DataTable
                  rows={data.dishes}
                  rowKey={(d) => d.id}
                  initialSort={{ key: "tomorrow", desc: true }}
                  columns={[
                    { key: "name", header: "Dish", sort: (d) => d.name, cell: (d) => <span className="font-medium">{d.name}</span> },
                    { key: "tomorrow", header: "Tomorrow", align: "right", sort: (d) => d.tomorrow, cell: (d) => count(d.tomorrow) },
                    { key: "week", header: "7 days", align: "right", sort: (d) => d.week, cell: (d) => count(d.week) },
                  ]}
                />
              </Panel>
              <Panel title="Buy before you run out" description="Stock against what the week should use." flush>
                <DataTable
                  rows={data.shortages}
                  rowKey={(d) => d.id}
                  empty="Stock covers the week, for every dish with a recipe."
                  columns={[
                    { key: "name", header: "Ingredient", cell: (d) => <span className="font-medium">{d.name}</span> },
                    { key: "stock", header: "In stock", align: "right", from: "sm", cell: (d) => `${count(d.stock)} ${d.unit.toLowerCase()}` },
                    { key: "short", header: "Buy", align: "right", cell: (d) => <span className="font-medium">{count(d.short)} {d.unit.toLowerCase()}</span> },
                    { key: "cost", header: "About", align: "right", cell: (d) => money(d.cost) },
                  ]}
                />
              </Panel>
            </div>
          </div>
        )
      }
    </Async>
  );
}
