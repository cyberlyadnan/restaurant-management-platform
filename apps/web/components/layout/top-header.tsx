"use client";

import type { SessionUser } from "@nodedr-restaurant/types";
import { Menu, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { buttonVariants } from "@/components/ui/button";
import { HeaderOrders } from "@/editions/slots/premium";
import { HeaderCalls } from "@/editions/slots/professional";
import { cn } from "@/lib/utils";
import { GlobalSearch } from "./global-search";
import { ThemeButton } from "./theme-button";
import { UserMenu } from "./user-menu";

export function TopHeader({ user, onOpenMobileMenu }: { user?: SessionUser; onOpenMobileMenu: () => void }) {
  const pathname = usePathname();
  const canOrder = user?.permissions.includes("orders.create");

  return (
    <header className="z-30 flex h-16 shrink-0 items-center gap-2 border-b bg-card px-3 sm:gap-3 sm:px-6 print:hidden">
      <button
        type="button"
        onClick={onOpenMobileMenu}
        className="flex size-10 shrink-0 items-center justify-center rounded-lg text-foreground hover:bg-muted lg:hidden"
        aria-label="Open navigation menu"
      >
        <Menu className="size-5" />
      </button>
      <div className="min-w-0 max-w-md flex-1">
        <GlobalSearch user={user} />
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
        <HeaderOrders user={user} />
        <HeaderCalls user={user} />
        {canOrder && !pathname?.startsWith("/pos") && (
          <Link href="/pos" className={cn(buttonVariants(), "hidden sm:inline-flex")}>
            <Plus /> New order
          </Link>
        )}
        <ThemeButton className="hidden sm:inline-flex" />
        <NotificationBell />
        <UserMenu user={user} />
      </div>
    </header>
  );
}
