"use client";

import type { SiteBookingDto } from "@nodedr-restaurant/types";
import { useMutation } from "@tanstack/react-query";
import { CalendarCheck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Field } from "@/components/kit/form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { dayLabel } from "@/lib/format";
import { clock, type Site } from "./site";

export function BookingDialog({ site, onClose }: { site: Site; onClose: () => void }) {
  const [form, setForm] = useState({ customerName: "", phone: "", guestCount: "2", day: site.today, time: "20:00", specialRequests: "" });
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
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              book.mutate();
            }}
          >
            <DialogHeader>
              <DialogTitle>Book a table</DialogTitle>
              <DialogDescription>At {site.restaurantName}, {site.branchName}.</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Day">{(id) => <Input id={id} type="date" required min={site.today} className="h-11" value={form.day} onChange={set("day")} />}</Field>
              <Field label="Time">{(id) => <Input id={id} type="time" required step={900} className="h-11" value={form.time} onChange={set("time")} />}</Field>
              <Field label="Guests">{(id) => <Input id={id} type="number" required min={1} max={50} className="h-11 text-base" value={form.guestCount} onChange={set("guestCount")} />}</Field>
              <Field label="Phone">{(id) => <Input id={id} type="tel" required minLength={6} maxLength={20} autoComplete="tel" className="h-11 text-base" value={form.phone} onChange={set("phone")} />}</Field>
            </div>
            <Field label="Your name">{(id) => <Input id={id} required maxLength={60} autoComplete="name" className="h-11 text-base" value={form.customerName} onChange={set("customerName")} />}</Field>
            <Field label="Occasion or request (optional)">{(id) => <Input id={id} maxLength={300} className="h-11 text-base" value={form.specialRequests} onChange={set("specialRequests")} />}</Field>
            <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={book.isPending}>{book.isPending ? "Booking…" : "Book the table"}</Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
