"use client";

import { FEATURE_CATALOG, getFeature, type FeatureKey } from "@nodedr-restaurant/types";
import { Check } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCurrentUser } from "@/hooks/use-auth";
import { planFor, useEntitlements } from "@/hooks/use-entitlements";

/** Shows the screen when the plan has it, otherwise what it would do and how to get it. */
export function FeatureGate({ feature, children }: { feature: FeatureKey; children: React.ReactNode }) {
  const { data, has } = useEntitlements();
  const user = useCurrentUser().data?.user;
  if (!data) return <Skeleton className="h-64 w-full rounded-2xl" />;
  if (has(feature)) return <>{children}</>;

  const definition = getFeature(feature)!;
  const plan = planFor(feature);
  const siblings = FEATURE_CATALOG.filter((f) => f.tier === definition.tier && f.key !== feature && !data.features.includes(f.key)).slice(0, 6);
  const canBuy = user?.permissions.includes("settings.manage") && !data.selfHosted;

  return (
    <div className="mx-auto mt-6 max-w-2xl overflow-hidden rounded-2xl bg-[linear-gradient(135deg,var(--sidebar)_0%,var(--sidebar-deep)_100%)] text-sidebar-foreground shadow-lg ring-1 ring-sidebar-border sm:mt-12">
      <div className="p-7 sm:p-10">
        <p className="text-sm font-medium text-sidebar-primary">Included in {plan}</p>
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight text-white">{definition.label}</h1>
        <p className="mt-2 text-base">{definition.description}.</p>
        {siblings.length > 0 && (
          <>
            <p className="mt-7 text-sm font-medium text-white">The same plan also gives you</p>
            <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              {siblings.map((f) => (
                <li key={f.key} className="flex items-center gap-2">
                  <Check className="size-4 shrink-0 text-sidebar-primary" /> {f.label}
                </li>
              ))}
            </ul>
          </>
        )}
        <div className="mt-8">
          {canBuy ? (
            <Link href="/settings/billing" className={buttonVariants({ size: "lg", className: "bg-sidebar-primary text-sidebar-primary-foreground hover:opacity-90" })}>
              Compare plans
            </Link>
          ) : (
            <p className="text-sm">
              {data.selfHosted ? "Contact your supplier to add this to your installation." : "Ask the owner of this restaurant to upgrade the plan."}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
