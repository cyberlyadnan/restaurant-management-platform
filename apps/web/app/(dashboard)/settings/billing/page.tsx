"use client";

import { BRAND } from "@/lib/brand";
import { FEATURE_CATALOG, type FeatureKey, type PlanDto, type RestaurantBillingOverview, type SubscriptionInvoiceDto } from "@nodedr-restaurant/types";
import { Check, Printer } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Segmented } from "@/components/kit/form";
import { Async, Panel, Pill, type Tone } from "@/components/kit/page";
import { DataTable } from "@/components/kit/table";
import { SubscriptionInvoicePrint } from "@/components/billing/subscription-invoice";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useBranch } from "@/hooks/use-branch";
import { useRestaurantBilling, useUpgradePlan } from "@/hooks/use-restaurant-billing";
import { useSettings } from "@/hooks/use-settings";
import { formatCurrency, humanize, money } from "@/lib/format";
import { PERIODS, planPrice, planSaving, type PlanPeriod } from "@/lib/plans";
import { cn } from "@/lib/utils";

const STATUS_TONE: Record<string, Tone> = { ACTIVE: "good", TRIAL: "info", PAID: "good", ISSUED: "warn", PENDING_PAYMENT: "warn", PAST_DUE: "bad", EXPIRED: "bad", SUSPENDED: "bad", CANCELLED: "neutral", VOID: "neutral", DRAFT: "neutral" };
const date = (value: string | Date) => new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export default function PlanBillingPage() {
  const query = useRestaurantBilling();
  return <Async query={query}>{(billing) => <Billing billing={billing} />}</Async>;
}

function Billing({ billing }: { billing: RestaurantBillingOverview }) {
  const { subscription, plan, usage, limits, invoices, pendingUpgrade } = billing;
  const [invoice, setInvoice] = useState<SubscriptionInvoiceDto | null>(null);
  const [printing, setPrinting] = useState(false);
  const restaurant = useSettings(useBranch().branchId).data?.restaurant;
  const usageRows = [
    { label: "Outlets", used: usage.branches, max: limits.maxBranches },
    { label: "Staff logins", used: usage.users, max: limits.maxUsers },
    { label: "Tables", used: usage.tables, max: limits.maxTables },
    { label: "Dishes", used: usage.products, max: limits.maxProducts },
  ];

  return (
    <div className="space-y-5">
      <section className="grid overflow-hidden rounded-2xl bg-sidebar text-sidebar-foreground lg:grid-cols-[1fr_1.4fr]">
        <div className="p-6 sm:p-8">
          <p className="text-sm">Your plan</p>
          <p className="mt-1 font-heading text-4xl font-semibold tracking-tight text-white">{subscription?.planName ?? plan?.name ?? "No plan"}</p>
          {subscription ? (
            <p className="mt-3 text-sm">
              {subscription.isTrial ? "Free trial" : humanize(subscription.status)} until {date(subscription.endDate)}
              <span className={cn("mt-0.5 block", subscription.daysRemaining <= 7 && "text-sidebar-primary")}>
                {subscription.daysRemaining > 0 ? `${subscription.daysRemaining} days left` : "Renew to keep billing"}
              </span>
            </p>
          ) : <p className="mt-3 text-sm">Pick a plan below to get started.</p>}
        </div>
        <dl className="grid content-center gap-x-10 gap-y-5 border-t border-sidebar-border p-6 sm:grid-cols-2 sm:p-8 lg:border-t-0 lg:border-l">
          {usageRows.map(({ label, used, max }) => {
            const share = max > 0 ? Math.min(100, (used / max) * 100) : 0;
            return (
              <div key={label}>
                <div className="flex justify-between text-sm"><dt>{label}</dt><dd className="text-white tabular-nums">{used} of {max}</dd></div>
                <div className="mt-2 h-1.5 rounded-full bg-white/10"><div className={cn("h-full rounded-full", share >= 90 ? "bg-marigold-400" : "bg-brand-400")} style={{ width: `${share}%` }} /></div>
              </div>
            );
          })}
        </dl>
      </section>

      {pendingUpgrade && (
        <div role="status" className="rounded-2xl bg-warning/12 px-5 py-4 text-sm">
          <strong className="font-semibold">{pendingUpgrade.planName} is waiting for your payment of {money(pendingUpgrade.amount)}.</strong>{" "}
          Our team confirms it once the payment arrives. Until then your current plan carries on.
        </div>
      )}

      <Plans billing={billing} />

      <Panel flush title="Invoices">
        <DataTable<SubscriptionInvoiceDto>
          rows={invoices}
          rowKey={(row) => row.id}
          onRowClick={setInvoice}
          empty="Your invoices will be listed here."
          columns={[
            { key: "number", header: "Invoice", cell: (row) => <span className="font-medium">{row.invoiceNumber}</span> },
            { key: "period", header: "For", from: "sm", cell: (row) => `${date(row.periodStart)} to ${date(row.periodEnd)}` },
            { key: "status", header: "Status", cell: (row) => <Pill tone={STATUS_TONE[row.status]}>{humanize(row.status)}</Pill> },
            { key: "total", header: "Total", align: "right", sort: (row) => Number(row.total), cell: (row) => formatCurrency(row.total) },
          ]}
        />
      </Panel>

      <Dialog open={!!invoice} onOpenChange={(open) => !open && setInvoice(null)}>
        <DialogContent className="sm:max-w-md">
          {invoice && (
            <>
              <DialogHeader>
                <DialogTitle>Invoice {invoice.invoiceNumber}</DialogTitle>
                <DialogDescription>{date(invoice.periodStart)} to {date(invoice.periodEnd)}</DialogDescription>
              </DialogHeader>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-muted-foreground">Plan fee</dt><dd className="tabular-nums">{formatCurrency(invoice.amount)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">GST</dt><dd className="tabular-nums">{formatCurrency(invoice.tax)}</dd></div>
                <div className="flex justify-between border-t pt-2 text-base font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatCurrency(invoice.total)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">{invoice.paidAt ? "Paid on" : "Due by"}</dt><dd>{date(invoice.paidAt ?? invoice.dueDate)}</dd></div>
              </dl>
              <DialogFooter><Button variant="outline" onClick={() => setPrinting(true)}><Printer /> Print</Button></DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
      {invoice && printing && (
        <SubscriptionInvoicePrint
          onDone={() => setPrinting(false)}
          invoice={{
            number: invoice.invoiceNumber,
            issued: date(invoice.createdAt),
            status: invoice.paidAt ? `Paid on ${date(invoice.paidAt)}` : `Due by ${date(invoice.dueDate)}`,
            billTo: restaurant?.legalName || restaurant?.name || "",
            plan: subscription?.planName ?? `${BRAND} plan`,
            period: `${date(invoice.periodStart)} to ${date(invoice.periodEnd)}`,
            subtotal: Number(invoice.amount),
            discount: 0,
            tax: Number(invoice.tax),
            total: Number(invoice.total),
          }}
        />
      )}
    </div>
  );
}

function Plans({ billing }: { billing: RestaurantBillingOverview }) {
  const [period, setPeriod] = useState<PlanPeriod>("MONTHLY");
  const [chosen, setChosen] = useState<PlanDto | null>(null);
  const upgrade = useUpgradePlan();
  const plans = [...billing.availablePlans].sort((a, b) => a.monthlyPrice - b.monthlyPrice);
  const currentSlug = billing.subscription?.planSlug;
  const current = plans.findIndex((p) => p.slug === currentSlug);

  return (
    <Panel
      title="Plans"
      description="Every plan includes everything in the one before it."
      action={<Segmented label="Pay" value={period} onChange={setPeriod} options={PERIODS} />}
    >
      <div className="grid gap-px overflow-hidden rounded-xl bg-border ring-1 ring-border sm:grid-cols-2 xl:grid-cols-4">
        {plans.map((plan, index) => {
          const before = new Set(plans[index - 1]?.features ?? []);
          const added = FEATURE_CATALOG.filter((f) => plan.features.includes(f.key as FeatureKey) && !before.has(f.key));
          const saving = planSaving(plan, period);
          const isCurrent = plan.slug === currentSlug;
          return (
            <div key={plan.id} className={cn("flex flex-col bg-card p-5", isCurrent && "bg-accent/60")}>
              <div className="flex items-center justify-between gap-2"><h3 className="font-heading text-lg font-semibold">{plan.name}</h3>{isCurrent && <Pill tone="good">Yours</Pill>}</div>
              <p className="mt-2 font-heading text-2xl font-semibold tabular-nums">{money(planPrice(plan, period))}</p>
              <p className="text-xs text-muted-foreground">{PERIODS.find((p) => p.value === period)!.per}{saving > 0 && `, ${saving}% less than monthly`}</p>
              <p className="mt-3 text-sm text-muted-foreground">Up to {plan.maxBranches} {plan.maxBranches === 1 ? "outlet" : "outlets"}, {plan.maxUsers} staff</p>
              <ul className="mt-4 flex-1 space-y-1.5 text-sm">
                {added.map((f) => <li key={f.key} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-primary" />{f.label}</li>)}
              </ul>
              <Button className="mt-5 w-full" variant={index > current ? "default" : "outline"} disabled={!!billing.pendingUpgrade} onClick={() => setChosen(plan)}>
                {isCurrent ? "Renew" : index > current ? `Move up to ${plan.name}` : `Change to ${plan.name}`}
              </Button>
            </div>
          );
        })}
      </div>

      <Dialog open={!!chosen} onOpenChange={(open) => !open && setChosen(null)}>
        <DialogContent className="sm:max-w-md">
          {chosen && (
            <>
              <DialogHeader>
                <DialogTitle>{chosen.name}, {money(planPrice(chosen, period))} {PERIODS.find((p) => p.value === period)!.per}</DialogTitle>
                <DialogDescription>We send your request to our team and make an invoice. The plan starts as soon as your payment is confirmed. Nothing is charged now.</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline" onClick={() => setChosen(null)}>Not now</Button>
                <Button
                  disabled={upgrade.isPending}
                  onClick={() => upgrade.mutate({ planSlug: chosen.slug, billingPeriod: period }, { onSuccess: () => { setChosen(null); toast.success("Request sent"); }, onError: (error) => toast.error(error.message) })}
                >
                  {upgrade.isPending ? "Sending…" : "Request this plan"}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </Panel>
  );
}
