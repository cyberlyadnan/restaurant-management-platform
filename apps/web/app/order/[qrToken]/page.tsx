"use client";

import { useQuery } from "@tanstack/react-query";
import { ExternalLink, Pencil, Star, Tag, UserCheck, UtensilsCrossed } from "lucide-react";
import { use, useState, useSyncExternalStore } from "react";
import { GuestCheckIn, loadStoredGuest } from "@/components/guest/guest-checkin";
import { MenuBrowser } from "@/components/guest/menu-browser";
import { useGuestCart } from "@/components/guest/use-guest-cart";
import { EmptyState } from "@/components/kit/page";
import { Skeleton } from "@/components/ui/skeleton";
import { GuestOrdering } from "@/editions/slots/professional";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import type { CheckedInGuest, GuestMenu } from "@/lib/guest-menu";

const subscribeClient = () => () => {};

export default function GuestMenuPage({ params }: { params: Promise<{ qrToken: string }> }) {
  const { qrToken } = use(params);
  const { data: menu, error } = useQuery({
    queryKey: ["guest-menu", qrToken],
    queryFn: () => api.get<GuestMenu>(`/public/menu/${qrToken}`),
    retry: false,
  });
  const cart = useGuestCart();

  const hydrated = useSyncExternalStore(
    subscribeClient,
    () => true,
    () => false,
  );
  const [guestOverride, setGuestOverride] = useState<CheckedInGuest | null>(null);
  const [editingGuest, setEditingGuest] = useState(false);

  const storedGuest = hydrated ? loadStoredGuest(qrToken) : null;
  const activeGuest = guestOverride ?? storedGuest;

  if (error) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-background">
        <EmptyState icon={UtensilsCrossed} title="This code does not work any more">
          Ask someone on the team for the menu.
        </EmptyState>
      </main>
    );
  }

  const offers = menu?.activeOffers ?? [];

  return (
    <div className="min-h-dvh bg-background pb-40">
      <header className="bg-[radial-gradient(90%_80%_at_100%_0%,color-mix(in_oklab,var(--sidebar-primary)_18%,transparent),transparent),linear-gradient(135deg,var(--sidebar)_0%,var(--sidebar-deep)_100%)] px-5 pt-7 pb-6 text-sidebar-foreground">
        <div className="mx-auto max-w-2xl">
          {menu ? (
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="font-heading text-3xl font-semibold tracking-tight text-white">
                  {menu.restaurantName}
                </h1>
                <p className="mt-1 text-sm">
                  {menu.branchName},{" "}
                  <span className="font-semibold text-sidebar-primary">{menu.tableName}</span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {activeGuest && !editingGuest && (
                  <button
                    type="button"
                    onClick={() => setEditingGuest(true)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white ring-1 ring-white/15 hover:bg-white/15"
                  >
                    <UserCheck className="size-3.5 text-sidebar-primary" />
                    <span>{activeGuest.customer.name}</span>
                    <Pencil className="size-3 opacity-75" />
                  </button>
                )}
                {menu.googleReviewUrl && (
                  <a
                    href={menu.googleReviewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-sidebar-primary px-3 py-1 text-xs font-semibold text-sidebar-primary-foreground hover:opacity-90"
                  >
                    <Star className="size-3.5 fill-current" />
                    <span>Google Review</span>
                    <ExternalLink className="size-3" />
                  </a>
                )}
              </div>
            </div>
          ) : (
            <>
              <Skeleton className="h-9 w-56 bg-white/10" />
              <Skeleton className="mt-2 h-5 w-36 bg-white/10" />
            </>
          )}
        </div>
      </header>

      {!hydrated || !menu ? (
        <div className="mx-auto max-w-2xl space-y-4 px-5 py-8">
          <Skeleton className="h-64 rounded-3xl" />
          <Skeleton className="h-32 rounded-2xl" />
        </div>
      ) : !activeGuest || editingGuest ? (
        <GuestCheckIn
          qrToken={qrToken}
          menu={menu}
          initial={activeGuest?.customer ?? null}
          onDone={(data) => {
            setGuestOverride(data);
            setEditingGuest(false);
          }}
          onCancel={activeGuest ? () => setEditingGuest(false) : undefined}
        />
      ) : (
        <>
          {offers.length > 0 && (
            <div className="border-b border-border bg-accent/40">
              <div className="mx-auto flex max-w-2xl items-center gap-2 overflow-x-auto px-4 py-2.5 sm:px-5">
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-accent-foreground">
                  <Tag className="size-3.5" /> Offers:
                </span>
                {offers.map((o) => (
                  <span
                    key={o.id}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-card px-2.5 py-1 text-xs font-medium text-foreground ring-1 ring-border"
                  >
                    <span className="font-semibold text-primary">{o.code}</span>
                    <span>
                      {o.type === "PERCENT" ? `${o.value}% off` : `${money(o.value)} off`}
                    </span>
                    {o.minOrder > 0 && (
                      <span className="text-muted-foreground">on {money(o.minOrder)}+</span>
                    )}
                  </span>
                ))}
              </div>
            </div>
          )}
          <main>
            <MenuBrowser
              categories={menu.categories}
              cart={cart}
              canOrder={menu.orderingEnabled}
            />
          </main>
          {menu.orderingEnabled && (
            <GuestOrdering
              qrToken={qrToken}
              menu={menu}
              cart={cart.cart}
              guest={activeGuest}
              onCartChange={cart.setCart}
            />
          )}
        </>
      )}
    </div>
  );
}
