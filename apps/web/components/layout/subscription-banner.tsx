"use client";

import { AlertTriangle, Clock } from "lucide-react";
import Link from "next/link";
import { useRestaurantBilling } from "@/hooks/use-restaurant-billing";
import { cn } from "@/lib/utils";

export function SubscriptionBanner() {
  const { data } = useRestaurantBilling();
  const subscription = data?.subscription;
  if (!subscription) return null;

  const stopped = subscription.status === "EXPIRED" || subscription.status === "SUSPENDED";
  if (!stopped && subscription.status !== "TRIAL") return null;
  const days = subscription.daysRemaining;

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-1 border-b px-4 py-2 text-sm sm:px-6 print:hidden",
        stopped ? "bg-destructive/10 text-destructive" : "bg-marigold-50 text-marigold-700 dark:bg-marigold-400/10 dark:text-marigold-300",
      )}
    >
      {stopped ? <AlertTriangle className="size-4 shrink-0" /> : <Clock className="size-4 shrink-0" />}
      <p className="min-w-0 flex-1">
        {stopped
          ? `Your plan has ${subscription.status === "EXPIRED" ? "expired" : "been suspended"}. You can view everything, but new orders are paused.`
          : `${days} ${days === 1 ? "day" : "days"} left in your ${data?.plan?.name ?? ""} trial.`}
      </p>
      <Link href="/settings/billing" className="font-medium underline underline-offset-4">
        {stopped ? "Renew plan" : "Choose a plan"}
      </Link>
    </div>
  );
}
