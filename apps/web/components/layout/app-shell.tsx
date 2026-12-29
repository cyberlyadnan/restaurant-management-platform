"use client";

import type { SessionUser } from "@nodedr-restaurant/types";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { AnnouncementBar, SubscriptionBanner } from "@/editions/slots/saas";
import { cn } from "@/lib/utils";
import { BranchSwitcher } from "./branch-switcher";
import { Logo } from "./logo";
import { PlanCard } from "./plan-card";
import { SidebarNav } from "./sidebar-nav";
import { TopHeader } from "./top-header";

const COLLAPSED_KEY = "restropulse_sidebar";
const listeners = new Set<() => void>();
const readCollapsed = () => localStorage.getItem(COLLAPSED_KEY) === "1";

function useCollapsed() {
  const collapsed = useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    readCollapsed,
    () => false,
  );
  const toggle = () => {
    localStorage.setItem(COLLAPSED_KEY, collapsed ? "0" : "1");
    listeners.forEach((notify) => notify());
  };
  return { collapsed, toggle };
}

export function AppShell({ user, children }: { user?: SessionUser; children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { collapsed, toggle } = useCollapsed();
  const pathname = usePathname();
  const canManage = user?.permissions.includes("settings.manage") ?? false;
  // Billing and the kitchen screen are worked at arm's length: give them the full width.
  const edgeToEdge = pathname?.startsWith("/pos") || pathname?.startsWith("/kds") || pathname?.startsWith("/captain");

  return (
    <div className="flex h-dvh overflow-hidden bg-background print:block print:h-auto print:overflow-visible">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground focus:not-sr-only focus:absolute focus:left-3 focus:top-3"
      >
        Skip to content
      </a>
      <aside
        className={cn(
          "hidden h-dvh shrink-0 flex-col border-r border-sidebar-border bg-[radial-gradient(120%_42%_at_0%_0%,color-mix(in_oklab,var(--sidebar-primary)_18%,transparent),transparent_70%),linear-gradient(180deg,var(--sidebar)_0%,var(--sidebar-deep)_100%)] shadow-[4px_0_24px_-14px_rgba(0,0,0,0.45)] transition-[width] duration-200 lg:flex print:hidden",
          collapsed ? "w-[4.25rem]" : "w-60",
        )}
      >
        <div className={cn("flex h-16 shrink-0 items-center border-b border-sidebar-border/70", collapsed ? "justify-center" : "justify-between pl-4 pr-2")}>
          <Link href="/dashboard" aria-label="RestroPulse, today">
            <Logo collapsed={collapsed} tone="sidebar" size={32} />
          </Link>
          {!collapsed && <CollapseButton collapsed={collapsed} onClick={toggle} />}
        </div>
        <div className="shrink-0 px-3 pt-4 pb-4">
          <BranchSwitcher collapsed={collapsed} />
        </div>
        <div className="scroll-slim min-h-0 flex-1 overflow-y-auto text-sidebar-foreground">
          <SidebarNav user={user} collapsed={collapsed} />
        </div>
        {collapsed ? (
          <div className="flex justify-center border-t border-sidebar-border py-3">
            <CollapseButton collapsed={collapsed} onClick={toggle} />
          </div>
        ) : (
          <PlanCard canManage={canManage} />
        )}
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          className="flex w-[17.5rem] flex-col gap-0 border-sidebar-border bg-[radial-gradient(120%_42%_at_0%_0%,color-mix(in_oklab,var(--sidebar-primary)_18%,transparent),transparent_70%),linear-gradient(180deg,var(--sidebar)_0%,var(--sidebar-deep)_100%)] p-0 text-sidebar-foreground [&_[data-slot=sheet-close]]:text-white [&_[data-slot=sheet-close]]:hover:bg-white/10"
        >
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <div className="flex h-16 shrink-0 items-center border-b border-sidebar-border/70 px-4">
            <Logo tone="sidebar" size={32} />
          </div>
          <div className="shrink-0 px-3 pt-4 pb-4">
            <BranchSwitcher />
          </div>
          <div className="scroll-slim min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <SidebarNav user={user} onNavigate={() => setMobileOpen(false)} />
          </div>
          <PlanCard canManage={canManage} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex h-dvh min-w-0 flex-1 flex-col overflow-hidden print:block print:h-auto print:overflow-visible">
        <TopHeader user={user} onOpenMobileMenu={() => setMobileOpen(true)} />
        <SubscriptionBanner />
        <AnnouncementBar />
        <main
          id="main"
          className={cn(
            "scroll-slim min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[radial-gradient(960px_280px_at_50%_-120px,color-mix(in_oklab,var(--primary)_7%,transparent),transparent)] print:overflow-visible print:bg-none print:p-0",
            edgeToEdge ? "p-3 sm:p-4" : "px-4 py-5 sm:px-6 sm:py-7 xl:px-8",
          )}
        >
          <div className={edgeToEdge ? "h-full" : "mx-auto max-w-[88rem]"}>{children}</div>
        </main>
      </div>
    </div>
  );
}

function CollapseButton({ collapsed, onClick }: { collapsed: boolean; onClick: () => void }) {
  const Icon = collapsed ? PanelLeftOpen : PanelLeftClose;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      className="flex size-9 items-center justify-center rounded-lg text-sidebar-foreground/75 outline-none hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-sidebar-ring"
    >
      <Icon className="size-4" />
    </button>
  );
}
