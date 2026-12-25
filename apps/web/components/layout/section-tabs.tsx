"use client";

import { Lock } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SectionTab } from "@/editions/nav/types";
import { hasPermission, useCurrentUser } from "@/hooks/use-auth";
import { useEntitlements } from "@/hooks/use-entitlements";
import { cn } from "@/lib/utils";

/** Tabs across the top of Settings and Stock. The first tab is the section's own page. */
export function SectionTabs({ tabs, label }: { tabs: SectionTab[]; label: string }) {
  const pathname = usePathname();
  const user = useCurrentUser().data?.user;
  const { data, has } = useEntitlements();
  return (
    <nav aria-label={label} className="scroll-slim mb-6 flex gap-1 overflow-x-auto border-b">
      {tabs
        .filter((tab) => !tab.permission || hasPermission(user, tab.permission))
        .map((tab, index) => {
          const active = index === 0 ? pathname === tab.href : pathname.startsWith(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "-mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-3 pb-2.5 text-sm font-medium",
                active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
              {tab.feature && data && !has(tab.feature) && <Lock className="size-3" aria-label="Not in your plan" />}
            </Link>
          );
        })}
    </nav>
  );
}
