"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { CartLines } from "@/components/guest/cart-lines";
import type { GuestCart } from "@/components/guest/use-guest-cart";
import { Field, Segmented } from "@/components/kit/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import { lastOrderKey, type Site } from "./site";

/** Basket and details, shown beside the menu on a computer and in a sheet on a phone. */
export function SiteCheckout({ site, cart }: { site: Site; cart: GuestCart }) {
  const router = useRouter();
  const [isDelivery, setDelivery] = useState(site.acceptsDelivery);
  const [form, setForm] = useState({ contactName: "", contactPhone: "", address: "", landmark: "", notes: "" });
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });
  const place = useMutation({
    mutationFn: () => api.post<{ token: string }>(`/public/sites/${site.slug}/orders`, { ...form, isDelivery, items: cart.items }),
    onSuccess: ({ token }) => {
      localStorage.setItem(lastOrderKey(site.slug), token);
      router.push(`/track/${token}`);
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "That did not go through. Please try again."),
  });
  if (cart.count === 0) return <p className="py-10 text-center text-sm text-muted-foreground">Add something from the menu to start an order.</p>;
  const missing = site.minOrder - cart.total;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        place.mutate();
      }}
    >
      <CartLines cart={cart} />
      <p className="flex justify-between border-t py-3 font-semibold"><span>Total, tax included</span><span className="tabular-nums">{money(cart.total)}</span></p>
      <div className="space-y-3 border-t pt-4">
        {site.acceptsDelivery && site.acceptsPickup && (
          <Segmented label="How would you like it?" className="grid w-full grid-cols-2" value={isDelivery ? "delivery" : "pickup"} onChange={(v) => setDelivery(v === "delivery")} options={[{ value: "delivery", label: "Delivery" }, { value: "pickup", label: "I will collect" }]} />
        )}
        <Field label="Your name">{(id) => <Input id={id} required autoComplete="name" maxLength={60} className="h-11 text-base" value={form.contactName} onChange={set("contactName")} />}</Field>
        <Field label="Phone">{(id) => <Input id={id} required type="tel" autoComplete="tel" minLength={6} maxLength={20} className="h-11 text-base" value={form.contactPhone} onChange={set("contactPhone")} />}</Field>
        {isDelivery && (
          <>
            <Field label="Address" hint={site.deliveryNote}>{(id) => <Textarea id={id} required rows={2} autoComplete="street-address" minLength={5} maxLength={300} className="text-base" value={form.address} onChange={set("address")} />}</Field>
            <Field label="Landmark (optional)">{(id) => <Input id={id} maxLength={120} className="h-11 text-base" value={form.landmark} onChange={set("landmark")} />}</Field>
          </>
        )}
        <Field label="Anything we should know? (optional)">{(id) => <Input id={id} maxLength={300} className="h-11 text-base" value={form.notes} onChange={set("notes")} />}</Field>
      </div>
      <Button type="submit" size="lg" className="mt-4 h-12 w-full text-base" disabled={place.isPending || missing > 0 || !site.openNow}>
        {!site.openNow ? "Closed right now" : missing > 0 ? `Add ${money(missing)} more to order` : place.isPending ? "Sending…" : `Place order, ${money(cart.total)}`}
      </Button>
      <p className="mt-2 text-center text-xs text-muted-foreground">Pay by cash or UPI when you {isDelivery ? "get" : "collect"} it.</p>
    </form>
  );
}
