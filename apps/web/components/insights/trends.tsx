"use client";

import { IndianRupee, ReceiptText, Scale, Users } from "lucide-react";
import { Heatmap, hourLabel, TrendChart } from "@/components/kit/charts";
import { Async, Delta, Panel, Stat, StatStrip } from "@/components/kit/page";
import type { DateRange } from "@/components/kit/range";
import { useBranchQuery } from "@/hooks/use-branch-api";
import { count, dayLabel, money, moneyShort } from "@/lib/format";

type Totals = Record<"netSales" | "orders" | "averageTicket" | "guests", number>;
interface Overview {
  from: string;
  to: string;
  previousFrom: string;
  previousTo: string;
  current: Totals;
  previous: Totals;
  days: { day: string; orders: number; revenue: number; previous: number | null }[];
  heatmap: { dow: number; hour: number; orders: number; revenue: number }[];
}
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function Trends({ range }: { range: DateRange }) {
  const query = useBranchQuery<Overview>("insights", "/insights/overview", { params: { ...range } });
  return (
    <Async query={query} rows={8}>
      {(data) => {
        const versus = `vs ${dayLabel(data.previousFrom)} to ${dayLabel(data.previousTo)}`;
        const busiest = data.heatmap.reduce<Overview["heatmap"][number] | null>((top, cell) => (!top || cell.orders > top.orders ? cell : top), null);
        return (
          <div className="space-y-5">
            <StatStrip>
              <Stat icon={IndianRupee} label="Net sales" value={money(data.current.netSales)}><Delta now={data.current.netSales} before={data.previous.netSales} label={versus} /></Stat>
              <Stat icon={ReceiptText} label="Bills" value={count(data.current.orders)}><Delta now={data.current.orders} before={data.previous.orders} label={versus} /></Stat>
              <Stat icon={Scale} label="Average bill" value={money(data.current.averageTicket)}><Delta now={data.current.averageTicket} before={data.previous.averageTicket} label={versus} /></Stat>
              <Stat icon={Users} label="Guests" value={count(data.current.guests)}><Delta now={data.current.guests} before={data.previous.guests} label={versus} /></Stat>
            </StatStrip>
            <Panel title="Sales against the period before">
              <TrendChart
                title="Sales by day"
                data={data.days}
                x="day"
                series={[{ key: "revenue", label: "This period" }, { key: "previous", label: "Period before", muted: true }]}
                format={money}
                formatAxis={moneyShort}
                labelFormat={(d) => dayLabel(d, true)}
                height={280}
              />
            </Panel>
            <Panel
              title="Rush hours"
              description={busiest && busiest.orders > 0 ? `Busiest: ${DAYS[busiest.dow]} at ${hourLabel(busiest.hour)}. Plan shifts and prep around the dark cells.` : "Bills by weekday and hour."}
            >
              {data.heatmap.length > 0 ? (
                <Heatmap cells={data.heatmap.map((c) => ({ ...c, value: c.orders }))} format={(n) => `${n} bills`} measure="Bills" />
              ) : (
                <p className="text-sm text-muted-foreground">No bills in this period.</p>
              )}
            </Panel>
          </div>
        );
      }}
    </Async>
  );
}
