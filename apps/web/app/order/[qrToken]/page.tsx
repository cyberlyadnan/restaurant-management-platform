"use client";

import { useQuery } from "@tanstack/react-query";
import { UtensilsCrossed } from "lucide-react";
import { use, useEffect, useState, useSyncExternalStore } from "react";
import { GuestCheckIn, loadStoredGuest } from "@/components/guest/guest-checkin";
import { MenuApp } from "@/components/guest/menu-app";
import { useGuestCart } from "@/components/guest/use-guest-cart";
import { EmptyState } from "@/components/kit/page";
import { useServerTheme } from "@/components/providers/theme-sync";
import { Skeleton } from "@/components/ui/skeleton";
import { GuestOrdering } from "@/editions/slots/professional";
import { api } from "@/lib/api";
import type { CheckedInGuest, GuestHub, GuestMenu } from "@/lib/guest-menu";

const subscribeClient = () => () => {};

export default function GuestMenuPage({ params }: { params: Promise<{ qrToken: string }> }) {
  const { qrToken } = use(params);
  const { data: menu, error } = useQuery({
    queryKey: ["guest-menu", qrToken],
    queryFn: () => api.get<GuestMenu>(`/public/menu/${qrToken}`),
    retry: false,
  });
  const cart = useGuestCart();
  const { setOverrideTheme } = useServerTheme();
  const theme = menu?.theme;
  useEffect(() => {
    if (theme) setOverrideTheme(theme);
  }, [theme, setOverrideTheme]);

  const hydrated = useSyncExternalStore(subscribeClient, () => true, () => false);
  const [checkedIn, setCheckedIn] = useState<CheckedInGuest | null>(null);
  const [asking, setAsking] = useState<"hello" | "order" | null>(null);
  const [hub, setHub] = useState<GuestHub | null>(null);
  const guest = checkedIn ?? (hydrated ? loadStoredGuest(qrToken) : null);

  // Say hello once per visit, after the menu has had a moment to be seen.
  const greet = !!menu && hydrated && !guest;
  useEffect(() => {
    const seen = `restropulse_hello:${qrToken}`;
    if (!greet || sessionStorage.getItem(seen)) return;
    const timer = setTimeout(() => {
      sessionStorage.setItem(seen, "1");
      setAsking((was) => was ?? "hello");
    }, 1_200);
    return () => clearTimeout(timer);
  }, [greet, qrToken]);

  if (error) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-background">
        <EmptyState icon={UtensilsCrossed} title="This code does not work any more">Ask someone on the team for the menu.</EmptyState>
      </main>
    );
  }
  if (!menu || !hydrated) return <MenuLoading />;

  return (
    <>
      <MenuApp menu={menu} cart={cart} guest={guest} onGuest={() => setAsking("hello")} onReview={menu.orderingEnabled ? () => setHub("review") : undefined} />
      {menu.orderingEnabled && (
        <GuestOrdering
          qrToken={qrToken}
          menu={menu}
          cart={cart.cart}
          guest={guest}
          onCartChange={cart.setCart}
          hub={hub}
          onHubChange={setHub}
          onNeedGuest={() => {
            setHub(null);
            setAsking("order");
          }}
        />
      )}
      <GuestCheckIn
        qrToken={qrToken}
        menu={menu}
        initial={guest?.customer ?? null}
        open={asking !== null}
        toOrder={asking === "order"}
        onClose={() => setAsking(null)}
        onDone={(data) => {
          setCheckedIn(data);
          if (asking === "order") setHub("cart");
          setAsking(null);
        }}
      />
    </>
  );
}

function MenuLoading() {
  return (
    <main aria-busy="true" aria-label="Opening the menu" className="mx-auto min-h-dvh w-full max-w-xl bg-background">
      <div className="h-48 bg-secondary" />
      <div className="space-y-5 p-4">
        <Skeleton className="h-12 rounded-2xl" />
        <Skeleton className="h-44 rounded-3xl" />
        <div className="flex gap-4 overflow-hidden">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="size-18 shrink-0 rounded-full" />)}</div>
        {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}
      </div>
    </main>
  );
}
