"use client";

import type { SessionUser } from "@nodedr-restaurant/types";
import { Lock } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "@/editions/nav";
import { NAV_GROUPS, type NavItem } from "@/editions/nav/types";
import { planFor, useEntitlements } from "@/hooks/use-entitlements";
import { cn } from "@/lib/utils";

/** The longest matching href wins, so /settings/staff does not also light up /settings. */
export function activeNavItem(pathname: string | null): NavItem | undefined {
  return NAV_ITEMS.filter((item) => pathname === item.href || pathname?.startsWith(`${item.href}/`)).sort(
    (a, b) => b.href.length - a.href.length,
  )[0];
}

export function visibleNav(user?: SessionUser): NavItem[] {
  return NAV_ITEMS.filter((item) => !item.permission || user?.permissions.includes(item.permission));
}

export function SidebarNav({
  user,
  collapsed = false,
  onNavigate,
}: {
  user?: SessionUser;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const active = activeNavItem(usePathname());
  const { data: entitlements } = useEntitlements();
  const items = visibleNav(user);

  return (
    <nav aria-label="Main" className={cn("flex flex-col gap-5 pb-4", collapsed ? "px-3" : "px-3")}>
      {NAV_GROUPS.map((group) => {
        const groupItems = items.filter((item) => item.group === group).sort((a, b) => a.order - b.order);
        if (groupItems.length === 0) return null;
        return (
          <div key={group}>
            {collapsed ? (
              <div className="mx-auto mb-2 h-px w-6 bg-sidebar-border first:hidden" />
            ) : (
              <p className="mb-1 px-2.5 text-xs text-sidebar-foreground/55">{group}</p>
            )}
            <ul className="flex flex-col gap-0.5">
              {groupItems.map((item) => {
                const isActive = active?.href === item.href;
                const locked = !!item.feature && !!entitlements && !entitlements.features.includes(item.feature);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={isActive ? "page" : undefined}
                      title={
                        locked ? `${item.label}: included in ${planFor(item.feature!)}` : collapsed ? item.label : undefined
                      }
                      className={cn(
                        "group relative flex h-9 items-center rounded-lg text-[0.84rem] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-sidebar-ring",
                        collapsed ? "justify-center" : "gap-2.5 px-2.5",
                        isActive
                          ? "bg-sidebar-accent text-white"
                          : "text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-white",
                        locked && !isActive && "text-sidebar-foreground/50",
                      )}
                    >
                      {isActive && <span className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-sidebar-primary" />}
                      <Icon
                        className={cn("size-[1.05rem] shrink-0", isActive && "text-sidebar-primary")}
                        strokeWidth={1.9}
                      />
                      {collapsed ? (
                        <span className="sr-only">{item.label}</span>
                      ) : (
                        <span className="flex-1 truncate">{item.label}</span>
                      )}
                      {locked && !collapsed && <Lock className="size-3.5 shrink-0 opacity-70" aria-label="Locked" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
