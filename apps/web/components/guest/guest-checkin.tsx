"use client";

import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { HeroCurve } from "@/components/kit/hero";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { api } from "@/lib/api";
import type { CheckedInGuest, GuestMenu } from "@/lib/guest-menu";
import { cn } from "@/lib/utils";
import { DishImage } from "./dish-image";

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

const STEPS = ["name", "phone", "birthday"] as const;

/** Three short questions, one at a time, instead of a form. */
export function GuestCheckIn({
  qrToken,
  menu,
  initial,
  open,
  toOrder,
  onDone,
  onClose,
}: {
  qrToken: string;
  menu: GuestMenu;
  initial: CheckedInGuest["customer"] | null;
  open: boolean;
  /** Asked because an order is waiting, not as a greeting. */
  toOrder: boolean;
  onDone: (guest: CheckedInGuest) => void;
  onClose: () => void;
}) {
  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent side="bottom" className="mx-auto max-w-xl gap-0 overflow-hidden rounded-t-3xl p-0 data-[side=bottom]:border-0 [&_[data-slot=sheet-close]]:text-white [&_[data-slot=sheet-close]]:hover:bg-white/15">
        {open && <Questions qrToken={qrToken} menu={menu} initial={initial} toOrder={toOrder} onDone={onDone} onClose={onClose} />}
      </SheetContent>
    </Sheet>
  );
}

function Questions({ qrToken, menu, initial, toOrder, onDone, onClose }: { qrToken: string; menu: GuestMenu; initial: CheckedInGuest["customer"] | null; toOrder: boolean; onDone: (guest: CheckedInGuest) => void; onClose: () => void }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState(initial?.name ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [birthday, setBirthday] = useState(initial?.birthday ?? "");
  const [marketingOptIn, setMarketingOptIn] = useState(initial?.marketingOptIn ?? true);
  const first = name.trim().split(/\s+/)[0];

  const checkIn = useMutation({
    mutationFn: (withBirthday: boolean) =>
      api.post<CheckedInGuest>(`/public/menu/${qrToken}/check-in`, {
        name: name.trim(),
        phone: phone.trim(),
        birthday: withBirthday ? birthday : "",
        marketingOptIn,
        tableSessionToken: menu.tableSessionToken,
      }),
    onSuccess: (data) => {
      saveStoredGuest(qrToken, data);
      toast.success(`Lovely to have you, ${data.customer.name.split(" ")[0]}`);
      onDone(data);
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Could not save your details"),
  });

  const key = STEPS[step];
  const digits = phone.replace(/\D/g, "");
  const ready = key === "name" ? name.trim().length >= 2 : key === "phone" ? digits.length >= 8 : !!birthday;
  const copy = {
    name: { title: "What should we call you?", hint: toOrder ? "So the team knows whose order it is." : "We like to greet guests by name." },
    phone: { title: `Hi ${first}, what is your number?`, hint: "Your bill and points are kept under it." },
    birthday: { title: `When is your birthday, ${first}?`, hint: `So ${menu.restaurantName} can wish you. You can skip this.` },
  }[key];
  const field = "mt-5 h-14 w-full min-w-0 rounded-2xl border-2 border-input bg-card px-4 text-lg font-medium outline-none placeholder:font-normal placeholder:text-muted-foreground/70 focus:border-primary";

  return (
    <>
      <div className="relative isolate overflow-hidden bg-hero px-5 pt-6 pb-7 text-white">
        <HeroCurve />
        <div className="flex items-center gap-2">
          {menu.categories.slice(0, 3).map((c, i) => c.items[0] && <DishImage key={c.id} name={c.items[0].name} category={c.name} imageUrl={c.items[0].imageUrl} className={cn("size-13 rounded-full border-3 border-hero", i > 0 && "-ml-5")} />)}
        </div>
        <p className="mt-4 text-sm text-white/85">{toOrder ? "Almost there" : `Welcome to ${menu.restaurantName}`}</p>
        <SheetTitle className="mt-1 font-heading text-2xl leading-tight font-semibold tracking-tight text-white">{toOrder ? "Who is this order for?" : `${menu.tableName} is all yours`}</SheetTitle>
      </div>
      <form
        className="px-5 pt-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]"
        onSubmit={(e) => {
          e.preventDefault();
          if (!ready) return;
          if (step < 2) setStep(step + 1);
          else checkIn.mutate(true);
        }}
      >
        <div className="flex items-center gap-1.5" role="img" aria-label={`Question ${step + 1} of 3`}>
          {STEPS.map((s, i) => <span key={s} className={cn("h-1.5 flex-1 rounded-full transition-colors", i <= step ? "bg-primary" : "bg-secondary")} />)}
        </div>
        <div key={key} className="animate-in duration-300 fade-in slide-in-from-right-6 motion-reduce:animate-none">
          <label htmlFor="guest-answer" className="mt-5 block font-heading text-xl leading-snug font-semibold">{copy.title}</label>
          <SheetDescription className="mt-1">{copy.hint}</SheetDescription>
          {key === "name" && <input id="guest-answer" autoFocus required minLength={2} maxLength={80} autoComplete="name" autoCapitalize="words" enterKeyHint="next" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} className={field} />}
          {key === "phone" && (
            <>
              <input id="guest-answer" autoFocus required type="tel" inputMode="tel" minLength={8} maxLength={20} autoComplete="tel" enterKeyHint="next" placeholder="98765 43210" value={phone} onChange={(e) => setPhone(e.target.value)} className={cn(field, "tabular-nums")} />
              <label className="mt-4 flex cursor-pointer items-start gap-3 text-sm">
                <input type="checkbox" checked={marketingOptIn} onChange={(e) => setMarketingOptIn(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-(--primary)" />
                <span>Send me offers from {menu.restaurantName}</span>
              </label>
            </>
          )}
          {key === "birthday" && <input id="guest-answer" type="date" max={new Date().toISOString().slice(0, 10)} value={birthday} onChange={(e) => setBirthday(e.target.value)} className={field} />}
        </div>
        <div className="mt-6 flex gap-2.5">
          {step > 0 && <Button type="button" variant="outline" aria-label="Back" className="size-13 rounded-2xl" onClick={() => setStep(step - 1)}><ArrowLeft /></Button>}
          <Button type="submit" className="h-13 flex-1 rounded-2xl text-base font-semibold" disabled={!ready || checkIn.isPending}>
            {step < 2 ? <>Next <ArrowRight /></> : checkIn.isPending ? "Saving…" : "Done"}
          </Button>
        </div>
        <Button type="button" variant="ghost" className="mt-2 h-11 w-full text-muted-foreground" disabled={checkIn.isPending} onClick={() => (step === 2 ? checkIn.mutate(false) : onClose())}>
          {step === 2 ? "Skip this" : toOrder ? "Back to the menu" : "Look at the menu first"}
        </Button>
      </form>
    </>
  );
}
