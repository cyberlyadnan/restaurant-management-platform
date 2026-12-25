"use client";

import type { SubscriptionPaymentMethod } from "@nodedr-restaurant/types";
import { useState } from "react";
import { MethodSelect, PAYMENT_METHODS, shortDate, StatusPill } from "@/components/admin/shared";
import { Field, NativeSelect } from "@/components/kit/form";
import { Async, PageHeader, Panel } from "@/components/kit/page";
import { DataTable } from "@/components/kit/table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { usePlatformAction, usePlatformQuery, type AdminPayment, type AdminRestaurant } from "@/hooks/use-platform";
import { api } from "@/lib/api";
import { formatCurrency } from "@/lib/format";

export default function PaymentsPage() {
  const query = usePlatformQuery<AdminPayment[]>("payments");
  return (
    <>
      <PageHeader title="Payments" description="Money received from restaurants. Approving an upgrade adds its payment here by itself."><RecordPayment /></PageHeader>
      <Panel flush>
        <Async query={query}>
          {(rows) => (
            <DataTable<AdminPayment>
              rows={rows}
              rowKey={(p) => p.id}
              empty="No payments yet."
              columns={[
                { key: "date", header: "Date", sort: (p) => p.paymentDate, cell: (p) => shortDate(p.paymentDate) },
                { key: "who", header: "Restaurant", sort: (p) => p.restaurant?.name ?? "", cell: (p) => <span className="font-medium">{p.restaurant?.name}</span> },
                { key: "method", header: "Paid by", from: "sm", cell: (p) => <>{PAYMENT_METHODS[p.method]}{p.reference && <span className="block text-xs text-muted-foreground">{p.reference}</span>}</> },
                { key: "by", header: "Entered by", from: "lg", cell: (p) => <span className="text-muted-foreground">{p.recordedBy?.name ?? "—"}</span> },
                { key: "status", header: "Status", cell: (p) => <StatusPill status={p.status} /> },
                { key: "amount", header: "Amount", align: "right", sort: (p) => Number(p.amount), cell: (p) => formatCurrency(p.amount) },
              ]}
            />
          )}
        </Async>
      </Panel>
    </>
  );
}

function RecordPayment() {
  const { data: restaurants = [] } = usePlatformQuery<AdminRestaurant[]>("restaurants");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ restaurantId: "", amount: "", method: "MANUAL_UPI" as SubscriptionPaymentMethod, reference: "" });
  const chosen = restaurants.find((r) => r.id === form.restaurantId) ?? restaurants[0];
  const save = usePlatformAction(
    () => api.post("/platform/payments", { restaurantId: chosen.id, subscriptionId: chosen.activeSubscription?.id, amount: Number(form.amount), method: form.method, reference: form.reference || undefined }),
    "Payment saved",
  );
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>Record a payment</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(undefined, { onSuccess: () => { setOpen(false); setForm({ ...form, amount: "", reference: "" }); } }); }}>
          <DialogHeader><DialogTitle>Record a payment</DialogTitle><DialogDescription>For money outside a plan request, such as setup or training.</DialogDescription></DialogHeader>
          <Field label="Restaurant">{(id) => <NativeSelect id={id} value={chosen?.id} onChange={(e) => setForm({ ...form, restaurantId: e.target.value })}>{restaurants.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</NativeSelect>}</Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Amount, ₹">{(id) => <Input id={id} type="number" min="1" step="0.01" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />}</Field>
            <Field label="Paid by">{(id) => <MethodSelect id={id} value={form.method} onChange={(method) => setForm({ ...form, method })} />}</Field>
          </div>
          <Field label="Reference">{(id) => <Input id={id} placeholder="UTR or cheque number" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />}</Field>
          <DialogFooter><Button type="submit" disabled={save.isPending || !chosen}>Save payment</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
