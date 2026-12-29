"use client";

import type { SiteBookingDto } from "@nodedr-restaurant/types";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, CalendarCheck, Minus, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Field } from "@/components/kit/form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { dayLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { clock, type Site } from "./site";

const DAY = 86_400_000;
const nextDays = (site: Site) =>
  Array.from({ length: 21 }, (_, i) => new Date(Date.parse(`${site.today}T00:00:00Z`) + i * DAY))
    .filter((d) => !site.closedDays.includes(d.getUTCDay()))
    .map((d) => d.toISOString().slice(0, 10));

/** Every half hour while the restaurant is open. A kitchen that closes after midnight stops at 11:30 pm here. */
function slots(site: Site, day: string): string[] {
  const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
  const open = Math.ceil(minutes(site.opensAt ?? "11:00") / 30) * 30;
  const close = minutes(site.closesAt ?? "23:00");
  const now = new Date();
  const earliest = day === site.today ? now.getHours() * 60 + now.getMinutes() + 30 : 0;
  const list: string[] = [];
  for (let at = open; at < (close > open ? close : 24 * 60); at += 30) {
    if (at >= earliest) list.push(`${String(Math.floor(at / 60)).padStart(2, "0")}:${String(at % 60).padStart(2, "0")}`);
  }
  return list;
}

function Chips({ label, value, onChange, options, className }: { label: string; value: string; onChange: (value: string) => void; options: { value: string; label: React.ReactNode; name?: string }[]; className?: string }) {
  return (
    <div>
      <p className="mb-2 font-medium">{label}</p>
      <div role="radiogroup" aria-label={label} className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
        {options.map((o) => (
          <button key={o.value} type="button" role="radio" aria-checked={o.value === value} aria-label={o.name} onClick={() => onChange(o.value)} className={cn("h-11 min-w-12 shrink-0 rounded-xl border px-3.5 font-medium whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", o.value === value ? "border-primary bg-primary text-primary-foreground" : "hover:border-foreground/30", className)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function BookingDialog({ site, onClose }: { site: Site; onClose: () => void }) {
  const [step, setStep] = useState<1 | 2>(1);
  const [days] = useState(() => nextDays(site).filter((d) => slots(site, d).length > 0));
  const [form, setForm] = useState(() => {
    const day = days[0] ?? site.today;
    const times = slots(site, day);
    return { customerName: "", phone: "", guestCount: "2", day, time: times.find((t) => t >= "20:00") ?? times.at(-1) ?? "20:00", specialRequests: "" };
  });
  const pickDay = (day: string) => {
    const times = slots(site, day);
    setForm({ ...form, day, time: times.includes(form.time) ? form.time : times[0] });
  };
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });
  const book = useMutation({
    mutationFn: () => api.post(`/public/sites/${site.slug}/bookings`, { ...form, guestCount: Number(form.guestCount) } satisfies SiteBookingDto),
    onError: (error) => toast.error(error instanceof Error ? error.message : "That did not go through. Please call us."),
  });
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        {book.isSuccess ? (
          <div className="py-6 text-center">
            <CalendarCheck className="mx-auto size-9 text-primary" strokeWidth={1.6} />
            <DialogTitle className="mt-3 text-xl">Your table is booked</DialogTitle>
            <p className="mt-1 text-muted-foreground">{form.guestCount} {form.guestCount === "1" ? "guest" : "guests"}, {dayLabel(form.day, true)} at {clock(form.time)}. {site.phone && `Call ${site.phone} if your plans change.`}</p>
            <Button size="lg" className="mt-6" onClick={onClose}>Done</Button>
          </div>
        ) : (
          <form
            className="min-w-0 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (step === 1) setStep(2);
              else book.mutate();
            }}
          >
            <DialogHeader>
              <DialogTitle className="text-xl">{step === 1 ? "Book a table" : "Who should we expect?"}</DialogTitle>
              <DialogDescription>{step === 1 ? `At ${site.restaurantName}, ${site.branchName}` : `Table for ${form.guestCount}, ${dayLabel(form.day, true)} at ${clock(form.time)}`}</DialogDescription>
            </DialogHeader>
            {step === 1 ? (
              <div className="min-w-0 space-y-5">
                <Chips
                  label="Which day?"
                  value={form.day}
                  onChange={pickDay}
                  className="h-16 px-3"
                  options={days.map((d) => ({
                    value: d,
                    name: dayLabel(d, true),
                    label: <span className="block text-center leading-tight"><span className="block text-xs font-normal opacity-80">{d === site.today ? "Today" : new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" })}</span><span className="mt-0.5 block text-base">{dayLabel(d)}</span></span>,
                  }))}
                />
                <Chips key={form.day} label="What time?" value={form.time} onChange={(time) => setForm({ ...form, time })} options={slots(site, form.day).map((t) => ({ value: t, label: clock(t) }))} />
                <div className="flex items-center justify-between gap-3 border-t pt-4">
                  <p id="guests" className="font-medium">How many of you?</p>
                  <div role="group" aria-labelledby="guests" className="flex items-center gap-1 rounded-xl border p-1">
                    <Button type="button" variant="ghost" size="icon" aria-label="One less" disabled={form.guestCount === "1"} onClick={() => setForm({ ...form, guestCount: String(Number(form.guestCount) - 1) })}><Minus /></Button>
                    <output aria-live="polite" className="w-8 text-center text-lg font-semibold tabular-nums">{form.guestCount}</output>
                    <Button type="button" variant="ghost" size="icon" aria-label="One more" disabled={form.guestCount === "50"} onClick={() => setForm({ ...form, guestCount: String(Number(form.guestCount) + 1) })}><Plus /></Button>
                  </div>
                </div>
                <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={days.length === 0}>Next</Button>
              </div>
            ) : (
              <>
                <Field label="Your name">{(id) => <Input id={id} required autoFocus maxLength={60} autoComplete="name" className="h-12 text-base" value={form.customerName} onChange={set("customerName")} />}</Field>
                <Field label="Phone">{(id) => <Input id={id} type="tel" inputMode="tel" required minLength={6} maxLength={20} autoComplete="tel" className="h-12 text-base" value={form.phone} onChange={set("phone")} />}</Field>
                <Field label="Is it a special day? (optional)">{(id) => <Input id={id} maxLength={300} placeholder="Birthday, anniversary, a window seat" className="h-12 text-base" value={form.specialRequests} onChange={set("specialRequests")} />}</Field>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" aria-label="Back" className="size-12 shrink-0" onClick={() => setStep(1)}><ArrowLeft /></Button>
                  <Button type="submit" size="lg" className="h-12 flex-1 text-base" disabled={book.isPending}>{book.isPending ? "Booking…" : "Book the table"}</Button>
                </div>
              </>
            )}
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
