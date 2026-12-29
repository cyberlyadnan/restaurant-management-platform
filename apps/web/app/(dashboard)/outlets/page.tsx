"use client";

import { IndianRupee, ReceiptText, Scale, Users } from "lucide-react";
import { FeatureGate } from "@/components/kit/feature-gate";
import { Async, Delta, PageHeader, Panel, Stat, StatStrip } from "@/components/kit/page";
import { BarList } from "@/components/kit/charts";
import { RangePicker, useDateRange } from "@/components/kit/range";
import { DataTable } from "@/components/kit/table";
import { useBranchQuery } from "@/hooks/use-branch-api";
import { count, money } from "@/lib/format";

type Totals = Record<"netSales" | "orders" | "averageTicket" | "guests" | "discounts" | "cancelled", number>;
interface Outlet extends Totals { id: string; name: string; address: string | null; previousSales: number; topItem: string | null; rating: number | null; ratings: number }

export default function OutletsPage() {
  return (
    <FeatureGate feature="multi_branch">
      <Outlets />
    </FeatureGate>
  );
}

function Outlets() {
  const range = useDateRange("month");
  const query = useBranchQuery<{ outlets: Outlet[]; total: Totals; previousSales: number }>("outlets", "/outlets/compare", { params: { ...range.range } });
  return (
    <>
      <PageHeader title="Outlets" description="Every outlet on the same scale."><RangePicker state={range} /></PageHeader>
      <Async query={query} rows={6}>
        {(data) => (
          <div className="space-y-5">
            <StatStrip>
              <Stat icon={IndianRupee} label="All outlets" value={money(data.total.netSales)}><Delta now={data.total.netSales} before={data.previousSales} label="vs period before" /></Stat>
              <Stat icon={ReceiptText} label="Bills" value={count(data.total.orders)} />
              <Stat icon={Scale} label="Average bill" value={money(data.total.averageTicket)} />
              <Stat icon={Users} label="Guests" value={count(data.total.guests)} />
            </StatStrip>
            <div className="grid items-start gap-5 xl:grid-cols-[22rem_1fr]">
              <Panel title="Net sales"><BarList rows={[...data.outlets].sort((a, b) => b.netSales - a.netSales).map((o) => ({ key: o.id, label: o.name, value: o.netSales }))} format={money} /></Panel>
              <Panel title="Side by side" flush>
                <DataTable
                  rows={data.outlets}
                  rowKey={(o) => o.id}
                  initialSort={{ key: "sales", desc: true }}
                  columns={[
                    { key: "name", header: "Outlet", sort: (o) => o.name, cell: (o) => <><span className="block font-medium">{o.name}</span><span className="text-xs text-muted-foreground">{o.topItem ? `Top dish: ${o.topItem}` : "No sales yet"}</span></> },
                    { key: "sales", header: "Net sales", align: "right", sort: (o) => o.netSales, cell: (o) => <><span className="block font-medium">{money(o.netSales)}</span><Delta now={o.netSales} before={o.previousSales} label="" /></> },
                    { key: "orders", header: "Bills", align: "right", from: "sm", sort: (o) => o.orders, cell: (o) => count(o.orders) },
                    { key: "average", header: "Average bill", align: "right", from: "md", sort: (o) => o.averageTicket, cell: (o) => money(o.averageTicket) },
                    { key: "discounts", header: "Discounts", align: "right", from: "lg", sort: (o) => o.discounts, cell: (o) => money(o.discounts) },
                    { key: "rating", header: "Rating", align: "right", sort: (o) => o.rating ?? 0, cell: (o) => (o.rating ? `${o.rating.toFixed(1)} (${o.ratings})` : "—") },
                  ]}
                />
              </Panel>
            </div>
          </div>
        )}
      </Async>
    </>
  );
}
