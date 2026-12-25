"use client";

import { FEATURE_CATALOG } from "@nodedr-restaurant/types";
import { Check } from "lucide-react";
import { Fragment } from "react";
import { usePublicPlans } from "@/hooks/use-public-plans";
import { count } from "@/lib/format";

const LIMITS = [["maxBranches", "Outlets"], ["maxUsers", "Staff logins"], ["maxTables", "Tables"], ["maxProducts", "Dishes"]] as const;
const GROUPS = [...new Set(FEATURE_CATALOG.map((f) => f.group))];

export function PlanCompare() {
  const { data: plans } = usePublicPlans();
  if (!plans) return null;
  return (
    <div className="relative overflow-x-auto rounded-2xl bg-card ring-1 ring-border">
      <table className="w-full min-w-2xl text-sm">
        <thead><tr className="border-b text-left"><th scope="col" className="sticky left-0 bg-card px-5 py-4 font-medium text-muted-foreground">Feature</th>{plans.map((p) => <th key={p.id} scope="col" className="px-4 py-4 text-center font-heading text-base font-semibold">{p.name}</th>)}</tr></thead>
        <tbody>
          {LIMITS.map(([key, label]) => <tr key={key} className="border-b"><th scope="row" className="sticky left-0 bg-card px-5 py-3 text-left font-normal">{label}</th>{plans.map((p) => <td key={p.id} className="px-4 py-3 text-center tabular-nums">{count(p.limits[key])}</td>)}</tr>)}
          {GROUPS.map((group) => (
            <Fragment key={group}>
              <tr className="border-b bg-muted"><th scope="colgroup" colSpan={plans.length + 1} className="px-5 py-2.5 text-left font-medium">{group}</th></tr>
              {FEATURE_CATALOG.filter((f) => f.group === group).map((f) => (
                <tr key={f.key} className="border-b last:border-0">
                  <th scope="row" className="sticky left-0 bg-card px-5 py-3 text-left font-normal">{f.label}</th>
                  {plans.map((p) => <td key={p.id} className="px-4 py-3">{p.features.includes(f.key) || p.features.includes("*") ? <Check aria-label="Included" className="mx-auto size-4 text-primary" /> : <span className="sr-only">Not included</span>}</td>)}
                </tr>
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}
