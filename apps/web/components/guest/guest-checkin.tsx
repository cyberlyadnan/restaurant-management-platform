"use client";

import { useMutation } from "@tanstack/react-query";
import { Cake, Gift, Phone, Sparkles, Tag, User } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Field } from "@/components/kit/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import type { CheckedInGuest, GuestMenu } from "@/lib/guest-menu";

const STORAGE_PREFIX = "restropulse_qr_guest_v1:";

export function loadStoredGuest(qrToken: string): CheckedInGuest | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${qrToken}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { savedAt: number; data: CheckedInGuest };
    // Expire local cache after 6 hours (matches guest JWT lifetime).
    if (!parsed?.data?.guestSessionToken || Date.now() - parsed.savedAt > 6 * 60 * 60 * 1000) {
      localStorage.removeItem(`${STORAGE_PREFIX}${qrToken}`);
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

export function saveStoredGuest(qrToken: string, data: CheckedInGuest) {
  if (typeof window === "undefined") return;
  localStorage.setItem(
    `${STORAGE_PREFIX}${qrToken}`,
    JSON.stringify({ savedAt: Date.now(), data }),
  );
}

export function GuestCheckIn({
  qrToken,
  menu,
  initial,
  onDone,
  onCancel,
}: {
  qrToken: string;
  menu: GuestMenu;
  initial?: CheckedInGuest["customer"] | null;
  onDone: (guest: CheckedInGuest) => void;
  onCancel?: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [birthday, setBirthday] = useState(initial?.birthday ?? "");
  const [marketingOptIn, setMarketingOptIn] = useState(initial?.marketingOptIn ?? true);

  const checkIn = useMutation({
    mutationFn: () =>
      api.post<CheckedInGuest>(`/public/menu/${qrToken}/check-in`, {
        name: name.trim(),
        phone: phone.trim(),
        birthday: birthday || "",
        marketingOptIn,
        tableSessionToken: menu.tableSessionToken,
      }),
    onSuccess: (data) => {
      saveStoredGuest(qrToken, data);
      toast.success(`Welcome, ${data.customer.name}!`);
      onDone(data);
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Could not save your details"),
  });

  const offers = menu.activeOffers ?? [];

  return (
    <div className="mx-auto max-w-md px-4 py-6 sm:px-5 sm:py-10">
      <div className="overflow-hidden rounded-3xl bg-card shadow-card ring-1 ring-border">
        <div className="bg-[linear-gradient(135deg,var(--sidebar)_0%,var(--sidebar-deep)_100%)] px-6 py-6 text-white">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-xs font-medium text-white">
            <Sparkles className="size-3.5 text-sidebar-primary" />
            <span>{menu.tableName}</span>
          </div>
          <h2 className="mt-3 font-heading text-2xl font-semibold tracking-tight">
            Welcome to {menu.restaurantName}
          </h2>
          <p className="mt-1 text-sm text-sidebar-foreground">
            Check in once to order from your table, track live status, pay seamlessly, and unlock birthday treats.
          </p>
        </div>

        {offers.length > 0 && (
          <div className="border-b border-border bg-accent/50 px-6 py-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-accent-foreground">
              <Tag className="size-3.5" />
              Active restaurant offers today
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {offers.slice(0, 3).map((o) => (
                <span
                  key={o.id}
                  className="inline-flex items-center gap-1 rounded-full bg-card px-2.5 py-0.5 text-xs font-medium text-foreground ring-1 ring-border"
                >
                  <span className="font-semibold text-primary">{o.code}</span>
                  <span>·</span>
                  <span>
                    {o.type === "PERCENT" ? `${o.value}% off` : `${money(o.value)} off`}
                  </span>
                </span>
              ))}
            </div>
          </div>
        )}

        <form
          className="space-y-4 p-6"
          onSubmit={(e) => {
            e.preventDefault();
            checkIn.mutate();
          }}
        >
          <Field label="Full name">
            {(id) => (
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id={id}
                  required
                  minLength={2}
                  maxLength={80}
                  autoComplete="name"
                  placeholder="Enter your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-11 pl-9 text-base"
                />
              </div>
            )}
          </Field>

          <Field label="Mobile / Contact number" hint="Used to link your table orders & send your digital bill and offers.">
            {(id) => (
              <div className="relative">
                <Phone className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id={id}
                  type="tel"
                  inputMode="tel"
                  required
                  minLength={8}
                  maxLength={20}
                  autoComplete="tel"
                  placeholder="e.g. 98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-11 pl-9 text-base"
                />
              </div>
            )}
          </Field>

          <Field
            label="Date of birth"
            hint="We send exclusive birthday discounts & complimentary treats on your special day."
          >
            {(id) => (
              <div className="relative">
                <Cake className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id={id}
                  type="date"
                  required
                  max={new Date().toISOString().slice(0, 10)}
                  value={birthday}
                  onChange={(e) => setBirthday(e.target.value)}
                  className="h-11 pl-9 text-base"
                />
              </div>
            )}
          </Field>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
            <input
              type="checkbox"
              checked={marketingOptIn}
              onChange={(e) => setMarketingOptIn(e.target.checked)}
              className="mt-0.5 size-4 rounded accent-[var(--primary)]"
            />
            <span>
              <span className="font-medium text-foreground">Send me birthday surprises & restaurant offers</span>
              <span className="block">We&apos;ll share special discounts and festive deals via WhatsApp/SMS.</span>
            </span>
          </label>

          <div className="flex gap-2 pt-1">
            {onCancel && (
              <Button type="button" variant="outline" size="lg" className="h-12" onClick={onCancel}>
                Cancel
              </Button>
            )}
            <Button type="submit" size="lg" className="h-12 flex-1 text-base" disabled={checkIn.isPending}>
              <Gift className="size-4" />
              {checkIn.isPending ? "Saving…" : initial ? "Update details" : "Continue to Menu"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
