"use client";

import { Download, IndianRupee, Landmark, Printer, Scale, Wallet } from "lucide-react";
import { useState } from "react";
import { BarList, ShareBar, TrendChart } from "@/components/kit/charts";
import { FeatureGate } from "@/components/kit/feature-gate";
import { Segmented } from "@/components/kit/form";
import { Async, PageHeader, Panel, Stat, StatStrip } from "@/components/kit/page";
import { RangePicker, rangeLabel, useDateRange } from "@/components/kit/range";
import { DataTable } from "@/components/kit/table";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useCurrentUser } from "@/hooks/use-auth";
import { useBranch } from "@/hooks/use-branch";
import { useBranchQuery, withParams } from "@/hooks/use-branch-api";
import { count, dayLabel, formatCurrency, humanize, money, moneyShort } from "@/lib/format";

interface SalesReport {
  from: string;
  to: string;
  totals: Record<"orders" | "gross" | "discounts" | "tax" | "tips" | "collected" | "refunds" | "refundCount" | "netSales" | "averageTicket" | "guests" | "cancelled", number>;
  days: { day: string; orders: number; revenue: number }[];
  items: { id: string; name: string; category: string; quantity: number; revenue: number }[];
  categories: { name: string; quantity: number; revenue: number }[];
  payments: { method: string; count: number; amount: number }[];
  types: { type: string; orders: number; revenue: number }[];
  taxes: { rate: number; sales: number; taxable: number; cgst: number; sgst: number; tax: number }[];
  staff: { id: string; name: string; orders: number; revenue: number }[];
}

const VIEWS = [
  { value: "summary", label: "Summary" },
  { value: "items", label: "Dishes" },
  { value: "tax", label: "GST" },
  { value: "staff", label: "Staff" },
] as const;
const EXPORTS = [
  { type: "days", label: "Sales by day" },
  { type: "orders", label: "Every bill" },
  { type: "items", label: "Dishes sold" },
  { type: "tax", label: "GST summary" },
];

export default function ReportsPage() {
  return (
    <FeatureGate feature="reports">
      <Reports />
    </FeatureGate>
  );
}

function Reports() {
  const { branchId } = useBranch();
  const user = useCurrentUser().data?.user;
  const range = useDateRange("month");
  const [view, setView] = useState<(typeof VIEWS)[number]["value"]>("summary");
  const report = useBranchQuery<SalesReport>("reports", "/reports/sales", { params: { ...range.range } });

  return (
    <>
      <PageHeader title="Reports" description={rangeLabel(range.range)}>
        <RangePicker state={range} />
        <Button variant="outline" size="icon" aria-label="Print this report" onClick={() => window.print()} className="print:hidden"><Printer /></Button>
        {user?.permissions.includes("data.export") && (
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button />}><Download /> Export</DropdownMenuTrigger>
            <DropdownMenuContent className="w-48" align="end">
              {EXPORTS.map(({ type, label }) => (
                <DropdownMenuItem key={type} render={<a href={`/api/v1${withParams("/reports/export", { branchId, type, ...range.range })}`} download />}>
                  {label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </PageHeader>
      <Async query={report} rows={8}>
        {(data) => (
          <div className="space-y-5">
            <StatStrip>
              <Stat icon={IndianRupee} label="Net sales" value={money(data.totals.netSales)}>After discounts and refunds</Stat>
              <Stat icon={Wallet} label="Collected" value={money(data.totals.collected)}>{count(data.totals.orders)} bills</Stat>
              <Stat icon={Scale} label="Average bill" value={money(data.totals.averageTicket)}>{count(data.totals.guests)} guests</Stat>
              <Stat icon={Landmark} label="GST" value={money(data.totals.tax)}>{money(data.totals.discounts)} given in discounts</Stat>
            </StatStrip>
            <Segmented label="Report" value={view} onChange={setView} options={VIEWS} className="print:hidden" />
            {view === "summary" && <Summary data={data} />}
            {view === "items" && (
              <div className="grid gap-5 xl:grid-cols-[1fr_22rem]">
                <Panel title="Dishes sold" flush>
                  <DataTable
                    rows={data.items}
                    rowKey={(i) => i.id}
                    initialSort={{ key: "revenue", desc: true }}
                    empty="Nothing sold in this period."
                    columns={[
                      { key: "name", header: "Dish", sort: (i) => i.name, cell: (i) => <span className="font-medium">{i.name}</span> },
                      { key: "category", header: "Category", from: "sm", sort: (i) => i.category, cell: (i) => i.category },
                      { key: "quantity", header: "Sold", align: "right", sort: (i) => i.quantity, cell: (i) => count(i.quantity) },
                      { key: "revenue", header: "Sales", align: "right", sort: (i) => i.revenue, cell: (i) => money(i.revenue) },
                    ]}
                  />
                </Panel>
                <Panel title="By category" className="h-fit">
                  <BarList rows={data.categories.map((c) => ({ key: c.name, label: c.name, value: c.revenue, note: `${count(c.quantity)} sold` }))} format={money} />
                </Panel>
              </div>
            )}
            {view === "tax" && (
              <Panel title="GST by rate" description="Menu prices include GST, so the taxable value is worked back from what guests paid." flush>
                <DataTable
                  rows={data.taxes}
                  rowKey={(t) => String(t.rate)}
                  empty="No taxed sales in this period."
                  columns={[
                    { key: "rate", header: "Rate", cell: (t) => <span className="font-medium">{t.rate}%</span> },
                    { key: "sales", header: "Sales with tax", align: "right", from: "sm", cell: (t) => formatCurrency(t.sales) },
                    { key: "taxable", header: "Taxable value", align: "right", cell: (t) => formatCurrency(t.taxable) },
                    { key: "cgst", header: "CGST", align: "right", from: "sm", cell: (t) => formatCurrency(t.cgst) },
                    { key: "sgst", header: "SGST", align: "right", from: "sm", cell: (t) => formatCurrency(t.sgst) },
                    { key: "tax", header: "Total GST", align: "right", cell: (t) => <span className="font-medium">{formatCurrency(t.tax)}</span> },
                  ]}
                />
              </Panel>
            )}
            {view === "staff" && (
              <Panel title="Sales by staff" flush>
                <DataTable
                  rows={data.staff}
                  rowKey={(s) => s.id}
                  initialSort={{ key: "revenue", desc: true }}
                  empty="No bills in this period."
                  columns={[
                    { key: "name", header: "Name", sort: (s) => s.name, cell: (s) => <span className="font-medium">{s.name}</span> },
                    { key: "orders", header: "Bills", align: "right", sort: (s) => s.orders, cell: (s) => count(s.orders) },
                    { key: "average", header: "Average bill", align: "right", from: "sm", sort: (s) => s.revenue / s.orders, cell: (s) => money(s.revenue / s.orders) },
                    { key: "revenue", header: "Sales", align: "right", sort: (s) => s.revenue, cell: (s) => money(s.revenue) },
                  ]}
                />
              </Panel>
            )}
          </div>
        )}
      </Async>
    </>
  );
}

function Summary({ data }: { data: SalesReport }) {
  const { totals } = data;
  return (
    <>
      <Panel title="Sales by day">
        <TrendChart title="Sales by day" data={data.days} x="day" series={[{ key: "revenue", label: "Sales" }]} format={money} formatAxis={moneyShort} labelFormat={(d) => dayLabel(d, true)} height={260} />
      </Panel>
      <div className="grid gap-5 lg:grid-cols-3">
        <Panel title="How guests paid">
          <ShareBar rows={data.payments.map((p) => ({ key: p.method, label: humanize(p.method), value: p.amount }))} format={money} />
        </Panel>
        <Panel title="Where orders came from">
          <ShareBar rows={data.types.map((t) => ({ key: t.type, label: humanize(t.type), value: t.revenue }))} format={money} />
        </Panel>
        <Panel title="From gross to net">
          <dl className="space-y-2 text-sm">
            {[
              ["Gross sales", totals.gross],
              ["Discounts", -totals.discounts],
              ["Refunds", -totals.refunds],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="tabular-nums">{money(value as number)}</dd>
              </div>
            ))}
            <div className="flex justify-between border-t pt-2 font-semibold">
              <dt>Net sales</dt>
              <dd className="tabular-nums">{money(totals.netSales)}</dd>
            </div>
            <p className="pt-1 text-xs text-muted-foreground">
              Net sales include {money(totals.tax)} GST.               {money(totals.tips)} in tips. {count(totals.cancelled)} orders cancelled, {count(totals.refundCount)} refunded.
            </p>
          </dl>
        </Panel>
      </div>
    </>
  );
}
