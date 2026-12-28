"use client";

import { FEATURE_CATALOG } from "@nodedr-restaurant/types";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useEntitlements } from "@/hooks/use-entitlements";

/** Sidebar footer: the current plan and what is still locked. */
export function PlanCard({ canManage, onNavigate }: { canManage: boolean; onNavigate?: () => void }) {
  const { data } = useEntitlements();
  if (!data) return null;
  const locked = FEATURE_CATALOG.length - FEATURE_CATALOG.filter((f) => data.features.includes(f.key)).length;
  const showUpgrade = canManage && locked > 0 && !data.selfHosted;

  return (
    <div className="border-t border-sidebar-border p-3">
      <div className="rounded-xl bg-sidebar-accent/70 p-3">
        <div className="flex items-baseline justify-between gap-2">
          <p className="truncate text-sm font-semibold text-sidebar-accent-foreground">{data.planName}</p>
          <p className="shrink-0 text-xs text-sidebar-foreground/70 tabular-nums">
            {FEATURE_CATALOG.length - locked}/{FEATURE_CATALOG.length} features
          </p>
        </div>
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-sidebar-border">
          <div
            className="h-full rounded-full bg-sidebar-primary"
            style={{ width: `${((FEATURE_CATALOG.length - locked) / FEATURE_CATALOG.length) * 100}%` }}
          />
        </div>
        {showUpgrade && (
          <Link
            href="/settings/billing"
            onClick={onNavigate}
            className="mt-2.5 inline-flex items-center gap-1 text-xs font-medium text-sidebar-primary hover:underline"
          >
            See what {locked} more would do <ArrowUpRight className="size-3.5" />
          </Link>
        )}
      </div>
    </div>
  );
}
