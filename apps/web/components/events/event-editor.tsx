"use client";

import { EVENT_KINDS, eventSchema, eventTotals, type EventLineDto } from "@nodedr-restaurant/types";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Field, NativeSelect } from "@/components/kit/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { useBranchMutation } from "@/hooks/use-branch-api";
import { formatCurrency } from "@/lib/format";
import type { EventRow } from "./quotation";

const TERMS = "50% advance confirms the booking. The balance is due on the day.\nFinal guest count to be confirmed 3 days before the event.";

export function EventEditor({ event, date, onClose, onSaved }: { event: EventRow | null; date?: string; onClose: () => void; onSaved?: (id: string) => void }) {
  const [lines, setLines] = useState<EventLineDto[]>(event?.lines ?? [{ name: "Dinner buffet", rate: 0, quantity: 1, perGuest: true }]);
  const [guests, setGuests] = useState(event?.guests ?? 50);
  const [discount, setDiscount] = useState(event?.discount ?? 0);
  const [taxPercent, setTax] = useState(event?.taxPercent ?? 5);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const totals = eventTotals({ guests, lines, discount, taxPercent });
  const save = useBranchMutation<unknown, { id: string }>((body) => ({ method: event ? "put" : "post", path: event ? `/events/${event.id}` : "/events", body }), { invalidates: ["events"], success: "Event saved" });
  const change = (at: number, patch: Partial<EventLineDto>) => setLines((was) => was.map((l, i) => (i === at ? { ...l, ...patch } : l)));

  return (
    <Sheet open onOpenChange={onClose}>
      <SheetContent className="w-full gap-0 data-[side=right]:sm:max-w-2xl">
        <SheetHeader className="border-b">
          <SheetTitle className="font-heading text-xl">{event ? "Edit event" : "New event"}</SheetTitle>
          <SheetDescription>{event?.acceptedAt ? "The host has accepted this quote. If the total changes, they will be asked again." : "Save it as an enquiry now, and price it when you are ready."}</SheetDescription>
        </SheetHeader>
        <form
          id="event-form"
          className="scroll-slim min-h-0 flex-1 space-y-6 overflow-y-auto p-4"
          onSubmit={(e) => {
            e.preventDefault();
            const parsed = eventSchema.safeParse({ ...Object.fromEntries(new FormData(e.currentTarget)), guests, discount, taxPercent, lines });
            if (!parsed.success) return setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
            save.mutate(parsed.data, { onSuccess: ({ id }) => { onClose(); onSaved?.(id); } });
          }}
        >
          <div className="grid grid-cols-2 gap-4">
            <Field label="Event" error={errors.title} className="col-span-2 sm:col-span-1">{(id) => <Input id={id} name="title" required minLength={2} placeholder="Kapoor wedding reception" defaultValue={event?.title} />}</Field>
            <Field label="Type" className="col-span-2 sm:col-span-1">{(id) => <NativeSelect id={id} name="kind" defaultValue={event?.kind ?? "Birthday"}>{EVENT_KINDS.map((k) => <option key={k}>{k}</option>)}</NativeSelect>}</Field>
            <Field label="Host" error={errors.hostName}>{(id) => <Input id={id} name="hostName" required defaultValue={event?.hostName} />}</Field>
            <Field label="Phone" error={errors.hostPhone}>{(id) => <Input id={id} name="hostPhone" type="tel" required defaultValue={event?.hostPhone} />}</Field>
            <Field label="Email (optional)" error={errors.hostEmail} className="col-span-2 sm:col-span-1">{(id) => <Input id={id} name="hostEmail" type="email" defaultValue={event?.hostEmail ?? ""} />}</Field>
            <Field label="Hall or address" className="col-span-2 sm:col-span-1">{(id) => <Input id={id} name="venue" placeholder="Rooftop" defaultValue={event?.venue ?? ""} />}</Field>
            <Field label="Date" error={errors.eventDate}>{(id) => <Input id={id} name="eventDate" type="date" required defaultValue={event?.eventDate ?? date} />}</Field>
            <Field label="Guests" error={errors.guests}>{(id) => <Input id={id} type="number" min="1" required value={guests || ""} onChange={(e) => setGuests(Number(e.target.value))} />}</Field>
            <Field label="Starts">{(id) => <Input id={id} name="startTime" type="time" defaultValue={event?.startTime ?? ""} />}</Field>
            <Field label="Ends">{(id) => <Input id={id} name="endTime" type="time" defaultValue={event?.endTime ?? ""} />}</Field>
          </div>

          <fieldset>
            <legend className="font-heading font-semibold">What you are charging for</legend>
            <ul className="mt-3 space-y-3">
              {lines.map((line, i) => (
                <li key={i} className="grid grid-cols-[1fr_5rem_auto] gap-2 rounded-xl bg-muted p-3 sm:grid-cols-[1fr_6.5rem_4.5rem_auto_auto] sm:items-center">
                  <Input aria-label="Item" className="col-span-3 bg-card sm:col-span-1" required value={line.name} placeholder="Decoration" onChange={(e) => change(i, { name: e.target.value })} />
                  <Input aria-label="Rate in rupees" className="bg-card" type="number" min="0" step="any" value={line.rate || ""} placeholder="Rate ₹" onChange={(e) => change(i, { rate: Number(e.target.value) })} />
                  <Input aria-label="Quantity" className="bg-card" type="number" min="0.01" step="any" required value={line.quantity || ""} onChange={(e) => change(i, { quantity: Number(e.target.value) })} />
                  <label className="col-span-2 flex items-center gap-2 text-sm whitespace-nowrap sm:col-span-1"><input type="checkbox" className="size-4 accent-[var(--primary)]" checked={line.perGuest} onChange={(e) => change(i, { perGuest: e.target.checked })} /> Per guest</label>
                  <Button type="button" size="icon" variant="ghost" className="justify-self-end" aria-label={`Remove ${line.name || "item"}`} onClick={() => setLines((was) => was.filter((_, n) => n !== i))}><Trash2 /></Button>
                </li>
              ))}
            </ul>
            <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => setLines((was) => [...was, { name: "", rate: 0, quantity: 1, perGuest: false }])}><Plus /> Add item</Button>
            {errors.lines && <p role="alert" className="mt-2 text-sm text-destructive">{errors.lines}</p>}
          </fieldset>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Discount (₹)">{(id) => <Input id={id} type="number" min="0" step="any" value={discount || ""} placeholder="0" onChange={(e) => setDiscount(Number(e.target.value))} />}</Field>
            <Field label="GST (%)">{(id) => <Input id={id} type="number" min="0" max="40" step="any" value={taxPercent} onChange={(e) => setTax(Number(e.target.value))} />}</Field>
            <Field label="Terms on the quotation" className="col-span-2">{(id) => <Textarea id={id} name="terms" rows={3} maxLength={1500} defaultValue={event ? (event.terms ?? "") : TERMS} />}</Field>
            <Field label="Notes for your team" hint="The host never sees these." className="col-span-2">{(id) => <Textarea id={id} name="notes" rows={2} maxLength={1000} defaultValue={event?.notes ?? ""} />}</Field>
          </div>
        </form>
        <div className="flex items-center justify-between gap-4 border-t p-4">
          <p className="text-sm text-muted-foreground">Total with GST <span className="block font-heading text-2xl font-semibold text-foreground tabular-nums">{formatCurrency(totals.total)}</span></p>
          <Button type="submit" form="event-form" size="lg" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save event"}</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
