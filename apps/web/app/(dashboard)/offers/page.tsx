"use client";

import { offerSchema } from "@nodedr-restaurant/types";
import { Plus, Tag } from "lucide-react";
import { useState } from "react";
import { FeatureGate } from "@/components/kit/feature-gate";
import { OfferBanner } from "@/components/guest/offer-banner";
import { Field, Segmented } from "@/components/kit/form";
import { Async, EmptyState, PageHeader, Panel, Pill, type Tone } from "@/components/kit/page";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useBranchMutation, useBranchQuery } from "@/hooks/use-branch-api";
import { count, dayLabel, money } from "@/lib/format";
import { cn } from "@/lib/utils";

interface Offer {
  id: string;
  code: string;
  name: string;
  type: "PERCENT" | "FLAT";
  value: number;
  minOrder: number;
  maxDiscount: number | null;
  startsAt: string | null;
  endsAt: string | null;
  daysOfWeek: number[];
  startTime: string | null;
  endTime: string | null;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
  discountGiven: number;
}
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const WEEK = [1, 2, 3, 4, 5, 6, 0];

/** Shown until the guest menu puts one of your own dishes there. */
const PICTURES = ["Chicken Biryani", "Virgin Mojito", "Paneer Tikka", "Gulab Jamun"];
const poster = (o: Pick<Offer, "code" | "name" | "type" | "value" | "minOrder" | "maxDiscount">) => ({ ...o, value: Number(o.value), minOrder: Number(o.minOrder), maxDiscount: o.maxDiscount ? Number(o.maxDiscount) : null });

function rules(o: Offer): string {
  const parts = [
    Number(o.minOrder) > 0 && `bills over ${money(Number(o.minOrder))}`,
    o.maxDiscount && `up to ${money(Number(o.maxDiscount))}`,
    o.daysOfWeek.length > 0 && WEEK.filter((d) => o.daysOfWeek.includes(d)).map((d) => DAYS[d]).join(", "),
    o.startTime && `${o.startTime} to ${o.endTime}`,
    o.endsAt && `until ${dayLabel(o.endsAt.slice(0, 10))}`,
  ].filter(Boolean);
  const text = parts.join(", ");
  return text ? text[0].toUpperCase() + text.slice(1) : "Any bill, any time";
}

function state(o: Offer): { label: string; tone: Tone } {
  const now = Date.now();
  if (!o.isActive) return { label: "Off", tone: "neutral" };
  if (o.endsAt && Date.parse(o.endsAt) < now) return { label: "Ended", tone: "neutral" };
  if (o.usageLimit && o.usedCount >= o.usageLimit) return { label: "Used up", tone: "warn" };
  if (o.startsAt && Date.parse(o.startsAt) > now) return { label: "Starts later", tone: "info" };
  return { label: "Live", tone: "good" };
}

export default function OffersPage() {
  return (
    <FeatureGate feature="offers">
      <Offers />
    </FeatureGate>
  );
}

function Offers() {
  const offers = useBranchQuery<Offer[]>("offers", "/offers");
  const [editing, setEditing] = useState<Offer | "new" | null>(null);
  const toggle = useBranchMutation<Offer>((o) => ({ method: "patch", path: `/offers/${o.id}/active`, body: { isActive: !o.isActive } }), { invalidates: ["offers"] });
  return (
    <>
      <PageHeader title="Offers" description="Guests see these on the QR menu. Your cashier applies the code at billing.">
        <Button onClick={() => setEditing("new")}><Plus /> New offer</Button>
      </PageHeader>
      <Async query={offers}>
        {(list) =>
          list.length === 0 ? (
            <Panel>
              <EmptyState icon={Tag} title="No offers yet" action={<Button onClick={() => setEditing("new")}>Create the first one</Button>}>
                Try 15% off on weekday afternoons, when tables sit empty.
              </EmptyState>
            </Panel>
          ) : (
            <ul className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
              {list.map((offer, i) => {
                const { label, tone } = state(offer);
                return (
                  <li key={offer.id} className="flex flex-col rounded-[1.75rem] border bg-card p-2 shadow-card">
                    <button type="button" aria-label={`Edit ${offer.name}`} onClick={() => setEditing(offer)} className="block rounded-3xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring">
                      <OfferBanner offer={poster(offer)} index={i} dish={{ name: PICTURES[i % PICTURES.length] }} className={cn(!offer.isActive && "opacity-55 saturate-50")} />
                    </button>
                    <div className="flex flex-1 items-start gap-3 p-3 pt-4">
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-2"><span className="truncate font-medium">{offer.name}</span><Pill tone={tone}>{label}</Pill></p>
                        <p className="mt-1 text-sm text-muted-foreground">{rules(offer)}</p>
                        <p className="mt-2 text-sm">Used {count(offer.usedCount)}{offer.usageLimit ? ` of ${offer.usageLimit}` : ""} times, {money(offer.discountGiven)} given</p>
                      </div>
                      <Switch checked={offer.isActive} aria-label={`${offer.code} is on`} onCheckedChange={() => toggle.mutate(offer)} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )
        }
      </Async>
      {editing && <OfferDialog offer={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function OfferDialog({ offer, onClose }: { offer: Offer | null; onClose: () => void }) {
  const [type, setType] = useState<Offer["type"]>(offer?.type ?? "PERCENT");
  const [days, setDays] = useState<number[]>(offer?.daysOfWeek ?? []);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState({ name: offer?.name ?? "", code: offer?.code ?? "", value: Number(offer?.value) || 0, minOrder: Number(offer?.minOrder) || 0, maxDiscount: offer?.maxDiscount ? Number(offer.maxDiscount) : null });
  const follow = (event: React.FormEvent<HTMLFormElement>) => {
    const form = new FormData(event.currentTarget);
    const text = (key: string) => String(form.get(key) ?? "");
    setDraft({ name: text("name"), code: text("code"), value: Number(text("value")), minOrder: Number(text("minOrder")), maxDiscount: Number(text("maxDiscount")) || null });
  };
  const save = useBranchMutation<unknown>((body) => ({ method: offer ? "put" : "post", path: offer ? `/offers/${offer.id}` : "/offers", body }), {
    invalidates: ["offers"],
    success: "Offer saved",
  });
  const remove = useBranchMutation(() => ({ method: "delete", path: `/offers/${offer?.id}` }), { invalidates: ["offers"], success: "Offer deleted" });

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = Object.fromEntries([...new FormData(event.currentTarget)].map(([key, value]) => [key, value === "" ? null : value]));
    const parsed = offerSchema.safeParse({ ...form, minOrder: form.minOrder ?? 0, type, daysOfWeek: days, isActive: offer?.isActive ?? true });
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((issue) => [String(issue.path[0]), issue.message])));
      return;
    }
    save.mutate(parsed.data, { onSuccess: onClose });
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{offer ? `Edit ${offer.code}` : "New offer"}</DialogTitle>
          <DialogDescription>This is what your guests will see.</DialogDescription>
        </DialogHeader>
        <OfferBanner offer={{ ...draft, name: draft.name || "Your offer", code: draft.code.toUpperCase() || "CODE", value: draft.value || (type === "PERCENT" ? 10 : 100), type }} dish={{ name: PICTURES[0] }} />
        <form onSubmit={submit} onInput={follow} className="grid grid-cols-2 gap-4">
          <Field label="Name" error={errors.name} className="col-span-2 sm:col-span-1">{(id) => <Input id={id} name="name" defaultValue={offer?.name} placeholder="Weekday lunch" required />}</Field>
          <Field label="Code" error={errors.code} className="col-span-2 sm:col-span-1">{(id) => <Input id={id} name="code" defaultValue={offer?.code} placeholder="LUNCH15" required className="font-mono uppercase" />}</Field>
          <Field label="Discount" error={errors.value}>
            {(id) => (
              <div className="flex gap-1.5">
                <Input id={id} name="value" type="number" min="1" step="any" required defaultValue={offer ? Number(offer.value) : undefined} />
                <Segmented label="Type" className="shrink-0" value={type} onChange={setType} options={[{ value: "PERCENT", label: "%" }, { value: "FLAT", label: "₹" }]} />
              </div>
            )}
          </Field>
          <Field label="Most it can take off" error={errors.maxDiscount}>
            {(id) => <Input id={id} name="maxDiscount" type="number" min="1" placeholder="No limit" disabled={type === "FLAT"} defaultValue={offer?.maxDiscount ? Number(offer.maxDiscount) : ""} />}
          </Field>
          <p className="col-span-2 -mb-1 border-t pt-4 text-sm text-muted-foreground">Rules. Leave one empty if it should not apply.</p>
          <Field label="Smallest bill" error={errors.minOrder}>{(id) => <Input id={id} name="minOrder" type="number" min="0" placeholder="Any" defaultValue={Number(offer?.minOrder) || ""} />}</Field>
          <Field label="Times it can be used" error={errors.usageLimit}>{(id) => <Input id={id} name="usageLimit" type="number" min="1" placeholder="No limit" defaultValue={offer?.usageLimit ?? ""} />}</Field>
          <fieldset className="col-span-2">
            <legend className="mb-1.5 text-sm font-medium">Days <span className="font-normal text-muted-foreground">(none picked means every day)</span></legend>
            <div className="flex flex-wrap gap-1.5">
              {WEEK.map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={days.includes(d)}
                  onClick={() => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d])}
                  className={cn("h-9 rounded-lg px-3 text-sm font-medium outline-none ring-1 focus-visible:ring-2 focus-visible:ring-ring", days.includes(d) ? "bg-primary text-primary-foreground ring-primary" : "text-muted-foreground ring-border hover:text-foreground")}
                >
                  {DAYS[d]}
                </button>
              ))}
            </div>
          </fieldset>
          <Field label="From time">{(id) => <Input id={id} name="startTime" type="time" defaultValue={offer?.startTime ?? ""} />}</Field>
          <Field label="To time" error={errors.endTime}>{(id) => <Input id={id} name="endTime" type="time" defaultValue={offer?.endTime ?? ""} />}</Field>
          <Field label="First day">{(id) => <Input id={id} name="startsAt" type="date" defaultValue={offer?.startsAt?.slice(0, 10) ?? ""} />}</Field>
          <Field label="Last day">{(id) => <Input id={id} name="endsAt" type="date" defaultValue={offer?.endsAt?.slice(0, 10) ?? ""} />}</Field>
          <div className="col-span-2 flex justify-between gap-2">
            {offer ? (
              <Button type="button" variant="ghost" className="text-destructive" disabled={remove.isPending} onClick={() => confirm(`Delete ${offer.code}? Past bills keep their discount.`) && remove.mutate(undefined, { onSuccess: onClose })}>
                Delete
              </Button>
            ) : <span />}
            <Button type="submit" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save offer"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
