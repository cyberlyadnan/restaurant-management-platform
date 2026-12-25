"use client";

import { FEATURE_CATALOG, featuresForTier, PLAN_TIERS, PLAN_TIER_LABELS, type PlanDto } from "@nodedr-restaurant/types";
import { useState } from "react";
import { Field } from "@/components/kit/form";
import { Async, PageHeader, Panel, Pill } from "@/components/kit/page";
import { DataTable } from "@/components/kit/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { usePlatformAction, usePlatformPlans } from "@/hooks/use-platform";
import { api } from "@/lib/api";
import { count, money } from "@/lib/format";

export default function PlansPage() {
  const query = usePlatformPlans();
  const [editing, setEditing] = useState<PlanDto | "new" | null>(null);
  return (
    <>
      <PageHeader title="Plans" description="Prices and features go live on the pricing page as soon as you save. Restaurants keep the price they already pay."><Button onClick={() => setEditing("new")}>New plan</Button></PageHeader>
      <Panel flush>
        <Async query={query}>
          {(plans) => (
            <DataTable<PlanDto>
              rows={plans}
              rowKey={(p) => p.id}
              onRowClick={setEditing}
              columns={[
                { key: "name", header: "Plan", cell: (p) => <span className="flex items-center gap-2 font-medium">{p.name}{p.isPopular && <Pill tone="good">Popular</Pill>}{!p.isActive && <Pill>Hidden</Pill>}</span> },
                { key: "month", header: "Monthly", align: "right", cell: (p) => money(Number(p.monthlyPrice)) },
                { key: "year", header: "Yearly", from: "sm", align: "right", cell: (p) => money(Number(p.yearlyPrice)) },
                { key: "limits", header: "Limits", from: "lg", cell: (p) => <span className="text-muted-foreground">{p.maxBranches} outlets, {p.maxUsers} staff, {p.maxTables} tables</span> },
                { key: "features", header: "Features", from: "md", align: "right", cell: (p) => `${p.features.length} of ${FEATURE_CATALOG.length}` },
                { key: "subs", header: "Restaurants", align: "right", cell: (p) => count(p._count?.subscriptions ?? 0) },
              ]}
            />
          )}
        </Async>
      </Panel>
      <Sheet open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <SheetContent className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
          {editing && <PlanForm key={editing === "new" ? "new" : editing.id} plan={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
        </SheetContent>
      </Sheet>
    </>
  );
}

const NUMBERS = [
  { key: "monthlyPrice", label: "Monthly, ₹" },
  { key: "quarterlyPrice", label: "3 months, ₹" },
  { key: "halfYearlyPrice", label: "6 months, ₹" },
  { key: "yearlyPrice", label: "Yearly, ₹" },
  { key: "maxBranches", label: "Outlets" },
  { key: "maxUsers", label: "Staff logins" },
  { key: "maxTables", label: "Tables" },
  { key: "maxProducts", label: "Dishes" },
  { key: "trialDays", label: "Free trial, days" },
  { key: "sortOrder", label: "Position on the page" },
] as const;
type NumberKey = (typeof NUMBERS)[number]["key"];

function PlanForm({ plan, onDone }: { plan: PlanDto | null; onDone: () => void }) {
  const [name, setName] = useState(plan?.name ?? "");
  const [description, setDescription] = useState(plan?.description ?? "");
  const [numbers, setNumbers] = useState(() => {
    const start = { monthlyPrice: "", quarterlyPrice: "", halfYearlyPrice: "", yearlyPrice: "", maxBranches: "1", maxUsers: "5", maxTables: "20", maxProducts: "200", trialDays: "14", sortOrder: "5" } as Record<NumberKey, string>;
    if (plan) for (const { key } of NUMBERS) start[key] = plan[key] == null ? "" : String(Number(plan[key]));
    return start;
  });
  const [flags, setFlags] = useState({ isActive: plan?.isActive ?? true, isPopular: plan?.isPopular ?? false });
  const [features, setFeatures] = useState<string[]>(plan?.features ?? featuresForTier("starter"));
  const save = usePlatformAction(() => {
    const values = Object.fromEntries(NUMBERS.filter(({ key }) => numbers[key] !== "").map(({ key }) => [key, Number(numbers[key])]));
    const dto = { name, description, ...values, ...flags, features };
    return plan ? api.patch(`/platform/plans/${plan.id}`, dto) : api.post("/platform/plans", { ...dto, slug: name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") });
  }, "Plan saved");

  return (
    <form className="flex min-h-0 flex-1 flex-col" onSubmit={(e) => { e.preventDefault(); save.mutate(undefined, { onSuccess: onDone }); }}>
      <SheetHeader><SheetTitle className="font-heading text-xl">{plan?.name ?? "New plan"}</SheetTitle><SheetDescription>{plan ? `Used by ${plan._count?.subscriptions ?? 0} so far.` : "Restaurants can buy it once it is visible."}</SheetDescription></SheetHeader>
      <div className="scroll-slim min-h-0 flex-1 space-y-5 overflow-y-auto px-4 pb-6">
        <Field label="Name">{(id) => <Input id={id} required minLength={2} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
        <Field label="One line about it">{(id) => <Input id={id} value={description} onChange={(e) => setDescription(e.target.value)} />}</Field>
        <div className="grid grid-cols-2 gap-4">
          {NUMBERS.map(({ key, label }) => (
            <Field key={key} label={label}>{(id) => <Input id={id} type="number" min={key.startsWith("max") ? 1 : 0} required={!["quarterlyPrice", "halfYearlyPrice"].includes(key)} value={numbers[key]} onChange={(e) => setNumbers({ ...numbers, [key]: e.target.value })} />}</Field>
          ))}
        </div>
        <div className="flex gap-6 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-[var(--primary)]" checked={flags.isActive} onChange={(e) => setFlags({ ...flags, isActive: e.target.checked })} /> On sale</label>
          <label className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-[var(--primary)]" checked={flags.isPopular} onChange={(e) => setFlags({ ...flags, isPopular: e.target.checked })} /> Mark as popular</label>
        </div>
        <div>
          <p className="font-medium">Features</p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">Fill in up to {PLAN_TIERS.map((tier) => <Button key={tier} type="button" size="sm" variant="outline" onClick={() => setFeatures(featuresForTier(tier))}>{PLAN_TIER_LABELS[tier]}</Button>)}</div>
          {PLAN_TIERS.map((tier) => (
            <fieldset key={tier} className="mt-4">
              <legend className="text-sm text-muted-foreground">{PLAN_TIER_LABELS[tier]}</legend>
              <div className="mt-1.5 grid gap-2 text-sm sm:grid-cols-2">
                {FEATURE_CATALOG.filter((f) => f.tier === tier).map((f) => (
                  <label key={f.key} className="flex items-center gap-2" title={f.description}><input type="checkbox" className="size-4 accent-[var(--primary)]" checked={features.includes(f.key)} onChange={(e) => setFeatures(e.target.checked ? [...features, f.key] : features.filter((k) => k !== f.key))} /> {f.label}</label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      </div>
      <SheetFooter className="border-t"><Button type="submit" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save plan"}</Button></SheetFooter>
    </form>
  );
}
