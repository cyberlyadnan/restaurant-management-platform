"use client";

import { EXPENSE_CATEGORIES } from "@nodedr-restaurant/types";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { BarList } from "@/components/kit/charts";
import { FeatureGate } from "@/components/kit/feature-gate";
import { Field, NativeSelect } from "@/components/kit/form";
import { Async, PageHeader, Panel } from "@/components/kit/page";
import { RangePicker, useDateRange } from "@/components/kit/range";
import { DataTable } from "@/components/kit/table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useBranchMutation, useBranchQuery } from "@/hooks/use-branch-api";
import { dayLabel, humanize, money } from "@/lib/format";
import { cn } from "@/lib/utils";

interface Expense { id: string; category: string; vendor: string | null; amount: number; paymentMethod: string; note: string | null; spentAt: string; createdBy: { name: string } | null }
interface ExpenseData {
  expenses: Expense[];
  categories: { name: string; amount: number }[];
  profit: { sales: number; foodCost: number; itemsWithoutCost: number; expenses: number; net: number };
}

export default function ExpensesPage() {
  return (
    <FeatureGate feature="expenses">
      <Expenses />
    </FeatureGate>
  );
}

function Expenses() {
  const range = useDateRange("thisMonth");
  const [adding, setAdding] = useState(false);
  const query = useBranchQuery<ExpenseData>("expenses", "/expenses", { params: { ...range.range } });
  const remove = useBranchMutation<string>((id) => ({ method: "delete", path: `/expenses/${id}` }), { invalidates: ["expenses"], success: "Expense removed" });
  return (
    <>
      <PageHeader title="Expenses & profit" description="What came in, what went out and what is left.">
        <RangePicker state={range} />
        <Button onClick={() => setAdding(true)}><Plus /> Add expense</Button>
      </PageHeader>
      <Async query={query} rows={8}>
        {(data) => (
          <div className="space-y-5">
            <Waterfall profit={data.profit} />
            <div className="grid items-start gap-5 xl:grid-cols-[1fr_22rem]">
              <Panel title="Every expense" flush>
                <DataTable
                  rows={data.expenses}
                  rowKey={(e) => e.id}
                  empty="Nothing recorded in this period. Add rent, salaries and bills to see real profit."
                  columns={[
                    { key: "date", header: "Date", sort: (e) => e.spentAt, cell: (e) => <span className="text-muted-foreground">{dayLabel(e.spentAt.slice(0, 10))}</span> },
                    { key: "category", header: "For", sort: (e) => e.category, cell: (e) => <><span className="font-medium">{e.category}</span>{(e.vendor || e.note) && <span className="block text-xs text-muted-foreground">{[e.vendor, e.note].filter(Boolean).join(", ")}</span>}</> },
                    { key: "method", header: "Paid by", from: "md", cell: (e) => humanize(e.paymentMethod) },
                    { key: "amount", header: "Amount", align: "right", sort: (e) => Number(e.amount), cell: (e) => <span className="font-medium">{money(Number(e.amount))}</span> },
                    { key: "delete", header: "", align: "right", className: "w-12", cell: (e) => (
                      <Button variant="ghost" size="icon-sm" aria-label={`Remove ${e.category} expense`} onClick={() => confirm(`Remove this ${money(Number(e.amount))} expense?`) && remove.mutate(e.id)}><Trash2 /></Button>
                    ) },
                  ]}
                />
              </Panel>
              <Panel title="Where it went">
                {data.categories.length ? <BarList rows={data.categories.map((c) => ({ key: c.name, label: c.name, value: c.amount }))} format={money} color="var(--chart-2)" /> : <p className="text-sm text-muted-foreground">Nothing spent yet.</p>}
              </Panel>
            </div>
          </div>
        )}
      </Async>
      {adding && <ExpenseDialog onClose={() => setAdding(false)} />}
    </>
  );
}

/** Sales, then each cost taken off it, on one shared scale. */
function Waterfall({ profit }: { profit: ExpenseData["profit"] }) {
  const { sales, foodCost, expenses, net, itemsWithoutCost } = profit;
  const scale = Math.max(sales, foodCost + expenses, 1);
  const pct = (n: number) => `${(Math.max(0, n) / scale) * 100}%`;
  const rows = [
    { label: "Sales, without GST", value: sales, left: 0, color: "var(--chart-1)" },
    { label: "Ingredients", value: -foodCost, left: Math.max(0, sales - foodCost), color: "var(--chart-2)" },
    { label: "Expenses", value: -expenses, left: Math.max(0, sales - foodCost - expenses), color: "var(--chart-2)" },
  ];
  return (
    <Panel>
      <div className="grid gap-6 lg:grid-cols-[16rem_1fr] lg:items-center">
        <div>
          <p className="text-sm text-muted-foreground">{net >= 0 ? "Left as profit" : "Running at a loss"}</p>
          <p className={cn("font-heading text-4xl font-semibold tracking-tight", net < 0 && "text-destructive")}>{money(net)}</p>
          <p className="mt-1 text-sm text-muted-foreground">{sales > 0 ? `${Math.round((net / sales) * 100)}% of sales` : "No sales in this period"}</p>
        </div>
        <dl className="space-y-3">
          {rows.map((row) => (
            <div key={row.label} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm sm:grid-cols-[9rem_1fr_7rem] sm:items-center">
              <dt className="text-muted-foreground">{row.label}</dt>
              <dd className="order-3 text-right font-medium tabular-nums sm:order-none sm:col-start-3">{money(row.value)}</dd>
              <div className="order-last col-span-2 h-3 rounded-full bg-chart-track sm:order-none sm:col-span-1 sm:col-start-2 sm:row-start-1">
                <div className="h-full rounded-full" style={{ marginLeft: pct(row.left), width: pct(Math.abs(row.value)), maxWidth: `calc(100% - ${pct(row.left)})`, background: row.color }} />
              </div>
            </div>
          ))}
          {itemsWithoutCost > 0 && <p className="text-xs text-muted-foreground">{itemsWithoutCost} sold dishes have no ingredient cost, so real profit is lower than this.</p>}
        </dl>
      </div>
    </Panel>
  );
}

function ExpenseDialog({ onClose }: { onClose: () => void }) {
  const add = useBranchMutation<Record<string, unknown>>((body) => ({ method: "post", path: "/expenses", body }), { invalidates: ["expenses"], success: "Expense added" });
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>Add an expense</DialogTitle></DialogHeader>
        <form
          className="grid grid-cols-2 gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            add.mutate(Object.fromEntries([...new FormData(event.currentTarget)].filter(([, v]) => v !== "")), { onSuccess: onClose });
          }}
        >
          <Field label="Amount">{(id) => <Input id={id} name="amount" type="number" min="1" step="0.01" required autoFocus />}</Field>
          <Field label="For">{(id) => <NativeSelect id={id} name="category">{EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</NativeSelect>}</Field>
          <Field label="Date">{(id) => <Input id={id} name="spentAt" type="date" defaultValue={new Date().toLocaleDateString("en-CA")} />}</Field>
          <Field label="Paid by">{(id) => <NativeSelect id={id} name="paymentMethod">{["CASH", "UPI", "CARD"].map((m) => <option key={m} value={m}>{humanize(m)}</option>)}</NativeSelect>}</Field>
          <Field label="Paid to" className="col-span-2">{(id) => <Input id={id} name="vendor" maxLength={120} placeholder="Landlord, gas agency…" />}</Field>
          <Field label="Note" className="col-span-2">{(id) => <Input id={id} name="note" maxLength={300} />}</Field>
          <Button type="submit" size="lg" className="col-span-2" disabled={add.isPending}>{add.isPending ? "Adding…" : "Add expense"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
