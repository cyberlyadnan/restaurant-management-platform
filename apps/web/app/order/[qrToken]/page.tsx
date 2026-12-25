"use client";

import { useQuery } from "@tanstack/react-query";
import { UtensilsCrossed } from "lucide-react";
import { use } from "react";
import { MenuBrowser } from "@/components/guest/menu-browser";
import { useGuestCart } from "@/components/guest/use-guest-cart";
import { EmptyState } from "@/components/kit/page";
import { Skeleton } from "@/components/ui/skeleton";
import { GuestOrdering } from "@/editions/slots/professional";
import { api } from "@/lib/api";
import type { GuestMenu } from "@/lib/guest-menu";

export default function GuestMenuPage({ params }: { params: Promise<{ qrToken: string }> }) {
  const { qrToken } = use(params);
  const { data: menu, error } = useQuery({ queryKey: ["guest-menu", qrToken], queryFn: () => api.get<GuestMenu>(`/public/menu/${qrToken}`), retry: false });
  const cart = useGuestCart();

  if (error) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-background">
        <EmptyState icon={UtensilsCrossed} title="This code does not work any more">Ask someone on the team for the menu.</EmptyState>
      </main>
    );
  }
  return (
    <div className="min-h-dvh bg-background pb-36">
      <header className="bg-sidebar px-5 pt-8 pb-7 text-sidebar-foreground">
        <div className="mx-auto max-w-2xl">
          {menu ? (
            <>
              <h1 className="font-heading text-3xl font-semibold tracking-tight text-white">{menu.restaurantName}</h1>
              <p className="mt-1.5 text-sm">{menu.branchName}, <span className="font-medium text-sidebar-primary">{menu.tableName}</span></p>
            </>
          ) : (
            <><Skeleton className="h-9 w-56 bg-white/10" /><Skeleton className="mt-2 h-5 w-36 bg-white/10" /></>
          )}
        </div>
      </header>
      <main>
        <MenuBrowser categories={menu?.categories} cart={cart} canOrder={!!menu?.orderingEnabled} />
      </main>
      {menu?.orderingEnabled && <GuestOrdering qrToken={qrToken} menu={menu} cart={cart.cart} onCartChange={cart.setCart} />}
    </div>
  );
}
