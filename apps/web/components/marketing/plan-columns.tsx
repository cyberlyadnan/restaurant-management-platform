"use client";

import { FEATURE_CATALOG } from "@nodedr-restaurant/types";
import { Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Segmented } from "@/components/kit/form";
import { Pill } from "@/components/kit/page";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { usePublicPlans } from "@/hooks/use-public-plans";
import { count, money } from "@/lib/format";
import { PERIODS, planPrice, planSaving, type PlanPeriod } from "@/lib/plans";
import { cn } from "@/lib/utils";

/** Live prices from the super admin's plan editor. */
export function PlanColumns() {
  const { data: plans, error } = usePublicPlans();
  const [period, setPeriod] = useState<PlanPeriod>("YEARLY");
  if (error) return <p className="py-10 text-center text-muted-foreground">Prices did not load. Please refresh the page.</p>;
  const months = PERIODS.find((p) => p.value === period)!.months;
  return (
    <>
      <div className="flex justify-center"><Segmented label="Pay" value={period} onChange={setPeriod} options={PERIODS} /></div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0">
        {!plans && Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-[34rem] rounded-2xl lg:rounded-none" />)}
        {plans?.map((plan, index) => {
          const before = new Set(plans[index - 1]?.features ?? []);
          const added = FEATURE_CATALOG.filter((f) => plan.features.includes(f.key) && !before.has(f.key));
          const saving = planSaving(plan, period);
          return (
            <div key={plan.id} className={cn("flex flex-col p-6", plan.isPopular ? "relative rounded-2xl bg-card shadow-card ring-2 ring-primary lg:-my-5 lg:py-11" : "rounded-2xl bg-card ring-1 ring-border lg:rounded-none lg:first:rounded-l-2xl lg:last:rounded-r-2xl")}>
              <div className="flex items-center justify-between gap-2"><h3 className="font-heading text-xl font-semibold text-foreground">{plan.name}</h3>{plan.isPopular && <Pill className="bg-primary text-primary-foreground">Most picked</Pill>}</div>
              <p className="mt-2 min-h-15 text-sm leading-relaxed text-muted-foreground">{plan.description}</p>
              <p className="mt-4"><span className="font-heading text-4xl font-semibold tracking-tight text-foreground tabular-nums">{money(planPrice(plan, period) / months)}</span><span className="text-sm text-muted-foreground"> a month</span></p>
              <p className={cn("mt-1 min-h-5 text-sm", plan.isPopular ? "font-medium text-primary" : "text-muted-foreground")}>{months > 1 ? `${money(planPrice(plan, period))} at once${saving > 0 ? `, saves ${saving}%` : ""}` : "Stop any month"}</p>
              <Link href={`/register?plan=${plan.slug}`} className={cn(buttonVariants({ variant: plan.isPopular ? "default" : "outline", size: "lg" }), "mt-5 w-full")}>Try {plan.trialDays} days free</Link>
              <p className="mt-6 text-sm font-medium">{index === 0 ? "To run one outlet" : `All of ${plans[index - 1].name}, and`}</p>
              <ul className="mt-3 flex-1 space-y-2 text-sm">{added.map((f) => <li key={f.key} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-primary" />{f.label}</li>)}</ul>
              <p className="mt-6 border-t border-border pt-4 text-sm text-muted-foreground">{plan.limits.maxBranches} {plan.limits.maxBranches === 1 ? "outlet" : "outlets"}, {plan.limits.maxUsers} staff, {plan.limits.maxTables} tables, {count(plan.limits.maxProducts)} dishes</p>
            </div>
          );
        })}
      </div>
    </>
  );
}
