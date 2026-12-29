"use client";

import { FEATURE_CATALOG, PLAN_TIERS, PLAN_TIER_LABELS, type BillingPeriod, type RestaurantStatus, type SubscriptionPaymentMethod, type UpdateThemeSettingsDto } from "@nodedr-restaurant/types";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { use, useState } from "react";
import { MethodSelect, PAYMENT_METHODS, shortDate, StatusPill } from "@/components/admin/shared";
import { SubscriptionActions } from "@/components/admin/subscription-actions";
import { Field, NativeSelect } from "@/components/kit/form";
import { Async, PageHeader, Panel, Pill } from "@/components/kit/page";
import { ThemeCustomizer } from "@/components/kit/theme-customizer";
import { DataTable } from "@/components/kit/table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { usePlatformAction, usePlatformPlans, usePlatformQuery, type AdminPayment, type AdminRestaurantDetail, type AdminSubscription } from "@/hooks/use-platform";
import { api } from "@/lib/api";
import { formatCurrency, humanize, money } from "@/lib/format";
import { numeric, PERIODS, planPrice, type PlanPeriod } from "@/lib/plans";

type Restaurant = AdminRestaurantDetail["restaurant"];

export default function RestaurantPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const query = usePlatformQuery<AdminRestaurantDetail>(`restaurants/${id}`);
  return (
    <>
      <Link href="/admin/restaurants" className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Restaurants</Link>
      <Async query={query}>{({ restaurant }) => <Detail restaurant={restaurant} />}</Async>
    </>
  );
}

function Detail({ restaurant }: { restaurant: Restaurant }) {
  const current = restaurant.subscriptions.find((s) => ["ACTIVE", "TRIAL"].includes(s.status));
  const setStatus = usePlatformAction((status: RestaurantStatus) => api.patch(`/platform/restaurants/${restaurant.id}/status`, { status }), "Status changed");
  const saveTheme = usePlatformAction((dto: UpdateThemeSettingsDto) => api.patch(`/platform/restaurants/${restaurant.id}/theme`, dto), "Restaurant theme saved");
  const suspended = restaurant.status === "SUSPENDED";
  return (
    <>
      <PageHeader title={restaurant.name} description={[restaurant.ownerName, restaurant.ownerEmail, restaurant.ownerPhone].filter(Boolean).join(", ")}>
        <StatusPill status={restaurant.status} />
        <Button
          variant="outline"
          disabled={setStatus.isPending}
          onClick={() => (suspended || confirm(`Suspend ${restaurant.name}? Their team cannot bill until you restore it.`)) && setStatus.mutate(suspended ? "ACTIVE" : "SUSPENDED")}
        >
          {suspended ? "Restore access" : "Suspend"}
        </Button>
      </PageHeader>
      <div className="grid items-start gap-5 xl:grid-cols-[3fr_2fr]">
        <div className="space-y-5">
          <Panel flush title="Plans" description={current ? `${current.plan.name} until ${shortDate(current.endDate)}` : "No plan is running."} action={<ChangePlan restaurant={restaurant} />}>
            <DataTable<AdminSubscription>
              rows={restaurant.subscriptions}
              rowKey={(s) => s.id}
              columns={[
                { key: "plan", header: "Plan", cell: (s) => <><span className="font-medium">{s.plan.name}</span><span className="block text-xs text-muted-foreground">{humanize(s.billingPeriod)}, {money(Number(s.amount))}</span></> },
                { key: "dates", header: "Dates", from: "sm", cell: (s) => `${shortDate(s.startDate)} to ${shortDate(s.endDate)}` },
                { key: "status", header: "Status", cell: (s) => <StatusPill status={s.status} /> },
                { key: "actions", header: "", align: "right", cell: (s) => <SubscriptionActions subscription={{ ...s, restaurant: { ...restaurant } }} /> },
              ]}
            />
          </Panel>
          <Features key={[...restaurant.featureGrants, "|", ...restaurant.featureBlocks].join()} restaurant={restaurant} planFeatures={current?.plan.features ?? []} />
          <ThemeCustomizer
            title="Restaurant theme"
            description="Override this restaurant's dashboard surface mode and accent color on the server."
            initialTheme={{
              mode: restaurant.themeMode,
              color: restaurant.themeColor,
              customColor: restaurant.themeCustomColor,
              sidebarStyle: restaurant.themeSidebarStyle,
            }}
            saving={saveTheme.isPending}
            livePreview={false}
            onSave={(dto) => saveTheme.mutate(dto)}
          />
        </div>
        <div className="space-y-5">
          <Panel title="Outlets">
            <ul className="space-y-3 text-sm">{restaurant.branches.map((b) => <li key={b.id}><p className="font-medium">{b.name}</p><p className="text-muted-foreground">{[b.address, b.phone].filter(Boolean).join(", ") || "No address"}</p></li>)}</ul>
          </Panel>
          <Panel title={`Team (${restaurant.users.length})`}>
            <ul className="space-y-3 text-sm">{restaurant.users.map((u) => <li key={u.id} className="flex items-center justify-between gap-3"><span className="min-w-0"><span className="block truncate font-medium">{u.name}</span><span className="block truncate text-muted-foreground">{u.email}</span></span><Pill>{u.isActive ? humanize(u.role.label) : "Off"}</Pill></li>)}</ul>
          </Panel>
          <Panel flush title="Payments">
            <DataTable<AdminPayment>
              rows={restaurant.subscriptionPayments}
              rowKey={(p) => p.id}
              empty="Nothing received yet."
              columns={[
                { key: "date", header: "Date", cell: (p) => shortDate(p.paymentDate) },
                { key: "method", header: "Paid by", cell: (p) => PAYMENT_METHODS[p.method] },
                { key: "amount", header: "Amount", align: "right", cell: (p) => formatCurrency(p.amount) },
              ]}
            />
          </Panel>
        </div>
      </div>
    </>
  );
}

function ChangePlan({ restaurant }: { restaurant: Restaurant }) {
  const { data: plans = [] } = usePlatformPlans();
  const [open, setOpen] = useState(false);
  const [planId, setPlanId] = useState("");
  const [period, setPeriod] = useState<PlanPeriod>("YEARLY");
  const [method, setMethod] = useState<SubscriptionPaymentMethod>("MANUAL_UPI");
  const [custom, setCustom] = useState("");
  const [reference, setReference] = useState("");
  const plan = plans.find((p) => p.id === planId) ?? plans[0];
  const amount = custom === "" ? (plan ? planPrice(numeric(plan), period) : 0) : Number(custom);
  const months = PERIODS.find((p) => p.value === period)!.months;
  const save = usePlatformAction(() => {
    const end = new Date();
    end.setMonth(end.getMonth() + months);
    return api.post(`/platform/restaurants/${restaurant.id}/subscriptions`, { planId: plan.id, billingPeriod: period satisfies BillingPeriod, amount, endDate: end.toISOString(), recordPayment: amount > 0, paymentMethod: method, paymentReference: reference || undefined });
  }, "Plan started");
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>Start a plan</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(undefined, { onSuccess: () => setOpen(false) }); }}>
          <DialogHeader><DialogTitle>Start a plan for {restaurant.name}</DialogTitle><DialogDescription>Begins today, replaces the running plan and records the payment.</DialogDescription></DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Plan">{(id) => <NativeSelect id={id} value={plan?.id} onChange={(e) => setPlanId(e.target.value)}>{plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</NativeSelect>}</Field>
            <Field label="For">{(id) => <NativeSelect id={id} value={period} onChange={(e) => setPeriod(e.target.value as PlanPeriod)}>{PERIODS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}</NativeSelect>}</Field>
            <Field label="Amount received, ₹" hint="Change it for a negotiated price">{(id) => <Input id={id} type="number" min="0" step="0.01" placeholder={String(amount)} value={custom} onChange={(e) => setCustom(e.target.value)} />}</Field>
            <Field label="Paid by">{(id) => <MethodSelect id={id} value={method} onChange={setMethod} />}</Field>
          </div>
          <Field label="Reference">{(id) => <Input id={id} value={reference} onChange={(e) => setReference(e.target.value)} />}</Field>
          <DialogFooter><Button type="submit" disabled={save.isPending || !plan}>Start {plan?.name}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Give one restaurant something its plan lacks, or take something away. */
function Features({ restaurant, planFeatures }: { restaurant: Restaurant; planFeatures: string[] }) {
  const [grants, setGrants] = useState(restaurant.featureGrants);
  const [blocks, setBlocks] = useState(restaurant.featureBlocks);
  const save = usePlatformAction(() => api.put(`/platform/restaurants/${restaurant.id}/features`, { featureGrants: grants, featureBlocks: blocks }), "Features saved");
  const changed = grants.slice().sort().join() !== restaurant.featureGrants.slice().sort().join() || blocks.slice().sort().join() !== restaurant.featureBlocks.slice().sort().join();
  const toggle = (key: string, on: boolean) => {
    const inPlan = planFeatures.includes(key);
    setGrants((g) => (on && !inPlan ? [...g, key] : g.filter((k) => k !== key)));
    setBlocks((b) => (!on && inPlan ? [...b, key] : b.filter((k) => k !== key)));
  };
  return (
    <Panel title="Features" description="Ticked features work for this restaurant. Changes here win over the plan." action={<Button size="sm" disabled={!changed || save.isPending} onClick={() => save.mutate(undefined)}>Save features</Button>}>
      <div className="space-y-5">
        {PLAN_TIERS.map((tier) => (
          <fieldset key={tier}>
            <legend className="text-sm font-medium">{PLAN_TIER_LABELS[tier]}</legend>
            <div className="mt-2 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              {FEATURE_CATALOG.filter((f) => f.tier === tier).map((f) => {
                const inPlan = planFeatures.includes(f.key);
                const on = grants.includes(f.key) || (inPlan && !blocks.includes(f.key));
                return (
                  <label key={f.key} className="flex items-center gap-2">
                    <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={on} onChange={(e) => toggle(f.key, e.target.checked)} />
                    <span className="flex-1">{f.label}</span>
                    {on !== inPlan && <Pill tone={on ? "good" : "bad"}>{on ? "Added" : "Taken off"}</Pill>}
                  </label>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>
    </Panel>
  );
}
