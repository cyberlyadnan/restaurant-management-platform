"use client";

import { RESTAURANT_STATUSES, type CreateRestaurantEnrollmentDto } from "@nodedr-restaurant/types";
import { Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { shortDate, StatusPill } from "@/components/admin/shared";
import { Field, NativeSelect } from "@/components/kit/form";
import { Async, PageHeader, Panel } from "@/components/kit/page";
import { DataTable } from "@/components/kit/table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { usePlatformAction, usePlatformPlans, usePlatformQuery, type AdminRestaurant } from "@/hooks/use-platform";
import { api } from "@/lib/api";
import { humanize, money } from "@/lib/format";
import { numeric, PERIODS, planPrice, type PlanPeriod } from "@/lib/plans";

export default function RestaurantsPage() {
  return <Suspense><Restaurants /></Suspense>;
}

function Restaurants() {
  const router = useRouter();
  const query = usePlatformQuery<AdminRestaurant[]>("restaurants");
  const [adding, setAdding] = useState(useSearchParams().get("new") === "1");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const word = search.trim().toLowerCase();
  return (
    <>
      <PageHeader title="Restaurants"><Button onClick={() => setAdding(true)}>Add a restaurant</Button></PageHeader>
      <Panel flush bodyClassName="pt-0">
        <div className="flex flex-wrap gap-3 border-b p-4">
          <div className="relative min-w-52 flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input type="search" aria-label="Find a restaurant" placeholder="Name, owner or email" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <NativeSelect aria-label="Status" className="w-44" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Any status</option>{RESTAURANT_STATUSES.map((s) => <option key={s} value={s}>{humanize(s)}</option>)}</NativeSelect>
        </div>
        <Async query={query}>
          {(rows) => (
            <DataTable<AdminRestaurant>
              rows={rows.filter((r) => (!status || r.status === status) && (!word || [r.name, r.ownerName, r.ownerEmail].some((v) => v?.toLowerCase().includes(word))))}
              rowKey={(r) => r.id}
              onRowClick={(r) => router.push(`/admin/restaurants/${r.id}`)}
              empty="No restaurant matches."
              columns={[
                { key: "name", header: "Restaurant", sort: (r) => r.name, cell: (r) => <><span className="font-medium">{r.name}</span><span className="block max-w-32 truncate text-xs text-muted-foreground sm:max-w-none">{r.ownerEmail}</span></> },
                { key: "plan", header: "Plan", sort: (r) => r.activeSubscription?.plan.sortOrder ?? 0, cell: (r) => r.activeSubscription?.plan.name ?? "None" },
                { key: "status", header: "Status", cell: (r) => <StatusPill status={r.status} /> },
                { key: "size", header: "Size", from: "md", cell: (r) => <span className="text-muted-foreground">{r.branchCount} {r.branchCount === 1 ? "outlet" : "outlets"}, {r.userCount} staff</span> },
                { key: "ends", header: "Plan ends", from: "sm", align: "right", sort: (r) => r.activeSubscription?.endDate ?? "", cell: (r) => shortDate(r.activeSubscription?.endDate) },
              ]}
            />
          )}
        </Async>
      </Panel>
      {adding && <EnrolDialog onClose={() => setAdding(false)} />}
    </>
  );
}

const newPassword = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) => "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789"[n % 54]).join("");

function EnrolDialog({ onClose }: { onClose: () => void }) {
  const { data: plans = [] } = usePlatformPlans();
  const [form, setForm] = useState({ name: "", branchName: "Main Branch", ownerName: "", ownerEmail: "", ownerPhone: "", planId: "", period: "MONTHLY" as PlanPeriod, status: "ACTIVE" as "ACTIVE" | "TRIAL" });
  const [password] = useState(newPassword);
  const [created, setCreated] = useState(false);
  const enrol = usePlatformAction((dto: CreateRestaurantEnrollmentDto) => api.post("/platform/restaurants", dto), "Restaurant added");
  const plan = plans.find((p) => p.id === form.planId) ?? plans[0];
  const text = (key: "name" | "branchName" | "ownerName" | "ownerEmail" | "ownerPhone") => ({ value: form[key], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value }) });

  if (created) {
    return (
      <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{form.name} is ready</DialogTitle><DialogDescription>Send these to the owner now. The password is not shown again.</DialogDescription></DialogHeader>
          <dl className="space-y-2 rounded-lg bg-muted p-4 text-sm"><div><dt className="text-muted-foreground">Email</dt><dd className="font-medium">{form.ownerEmail}</dd></div><div><dt className="text-muted-foreground">Password</dt><dd className="font-mono">{password}</dd></div></dl>
          <DialogFooter><Button onClick={onClose}>Done</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!plan) return;
            enrol.mutate(
              { name: form.name, branchName: form.branchName, ownerName: form.ownerName, ownerEmail: form.ownerEmail, ownerPhone: form.ownerPhone || undefined, initialPassword: password, planId: plan.id, billingPeriod: form.period, amount: planPrice(numeric(plan), form.period), status: form.status, currency: "INR", timezone: "Asia/Kolkata" },
              { onSuccess: () => setCreated(true) },
            );
          }}
        >
          <DialogHeader><DialogTitle>Add a restaurant</DialogTitle><DialogDescription>Creates the first outlet and the owner&apos;s login.</DialogDescription></DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Restaurant">{(id) => <Input id={id} required minLength={2} autoFocus {...text("name")} />}</Field>
            <Field label="First outlet">{(id) => <Input id={id} required minLength={2} {...text("branchName")} />}</Field>
            <Field label="Owner">{(id) => <Input id={id} required minLength={2} {...text("ownerName")} />}</Field>
            <Field label="Phone">{(id) => <Input id={id} type="tel" {...text("ownerPhone")} />}</Field>
            <Field label="Owner's email" className="sm:col-span-2">{(id) => <Input id={id} type="email" required {...text("ownerEmail")} />}</Field>
            <Field label="Plan">{(id) => <NativeSelect id={id} value={plan?.id} onChange={(e) => setForm({ ...form, planId: e.target.value })}>{plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</NativeSelect>}</Field>
            <Field label="Pays" hint={plan && `${money(planPrice(numeric(plan), form.period))} ${PERIODS.find((p) => p.value === form.period)!.per}`}>{(id) => <NativeSelect id={id} value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value as PlanPeriod })}>{PERIODS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}</NativeSelect>}</Field>
            <Field label="Start as" hint={form.status === "ACTIVE" ? "Records the first payment as received." : undefined}>{(id) => <NativeSelect id={id} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as "ACTIVE" | "TRIAL" })}><option value="ACTIVE">Paying customer</option><option value="TRIAL">Free trial</option></NativeSelect>}</Field>
          </div>
          <DialogFooter><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" disabled={enrol.isPending || !plan}>{enrol.isPending ? "Adding…" : "Add restaurant"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
