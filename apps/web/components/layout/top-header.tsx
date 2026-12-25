"use client";

import type { SessionUser } from "@nodedr-restaurant/types";
import { Menu, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { buttonVariants } from "@/components/ui/button";
import { headerExtras } from "@/editions/header";
import { cn } from "@/lib/utils";
import { GlobalSearch } from "./global-search";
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
        {headerExtras.map((Extra, index) => (
          <Extra key={index} user={user} />
        ))}
        {canOrder && !pathname?.startsWith("/pos") && (
          <Link href="/pos" className={cn(buttonVariants(), "hidden sm:inline-flex")}>
            <Plus /> New order
          </Link>
        )}
        <NotificationBell />
        <UserMenu user={user} />
      </div>
    </header>
  );
}
