"use client";

import { getFeature, PLAN_TIER_LABELS, type EntitlementsDto, type FeatureKey } from "@nodedr-restaurant/types";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export function useEntitlements() {
  const query = useQuery({
    queryKey: ["entitlements"],
    queryFn: () => api.get<EntitlementsDto>("/entitlements"),
    staleTime: 60_000,
  });
  const has = (feature: FeatureKey) => query.data?.features.includes(feature) ?? false;
  return { ...query, has };
}

/** "Premium" for a feature that starts in the Premium plan. */
export function planFor(feature: FeatureKey): string {
  const tier = getFeature(feature)?.tier;
  return tier ? PLAN_TIER_LABELS[tier] : "a higher plan";
}
