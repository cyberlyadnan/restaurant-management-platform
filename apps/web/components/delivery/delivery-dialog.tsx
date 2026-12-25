"use client";

import { DELIVERY_CHANNELS, type CartItemDto } from "@nodedr-restaurant/types";
import { useState } from "react";
import { Field, NativeSelect } from "@/components/kit/form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useBranchMutation } from "@/hooks/use-branch-api";
import { humanize } from "@/lib/format";

/** Address step after the cart: sends the order to the kitchen and the dispatch board together. */
export function DeliveryDialog({
  items,
  onOpenChange,
  onPlaced,
}: {
  items: CartItemDto[];
  onOpenChange: (open: boolean) => void;
  onPlaced: () => void;
}) {
  const [channel, setChannel] = useState<(typeof DELIVERY_CHANNELS)[number]>("DIRECT");
  const place = useBranchMutation<Record<string, unknown>>((body) => ({ method: "post", path: "/deliveries", body }), {
    invalidates: ["deliveries", "orders", "dashboard", "kds"],
    success: "Sent to the kitchen and the delivery board",
  });

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Where is it going?</DialogTitle>
          <DialogDescription>Riders see this address on the delivery board.</DialogDescription>
        </DialogHeader>
        <form
          className="grid grid-cols-2 gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            const form = Object.fromEntries([...new FormData(event.currentTarget)].filter(([, value]) => value !== ""));
            place.mutate({ ...form, channel, items }, { onSuccess: onPlaced });
          }}
        >
          <Field label="Name">{(id) => <Input id={id} name="contactName" required maxLength={80} autoFocus />}</Field>
          <Field label="Phone">{(id) => <Input id={id} name="contactPhone" type="tel" required minLength={6} maxLength={20} />}</Field>
          <Field label="Address" className="col-span-2">{(id) => <Textarea id={id} name="address" required minLength={3} maxLength={300} rows={2} />}</Field>
          <Field label="Landmark (optional)" className="col-span-2">{(id) => <Input id={id} name="landmark" maxLength={120} />}</Field>
          <Field label="Came from">
            {(id) => (
              <NativeSelect id={id} value={channel} onChange={(e) => setChannel(e.target.value as typeof channel)}>
                {DELIVERY_CHANNELS.map((c) => (
                  <option key={c} value={c}>{c === "DIRECT" ? "Phone or walk-in" : humanize(c)}</option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field label="Their order number">
            {(id) => <Input id={id} name="channelRef" maxLength={60} disabled={channel === "DIRECT"} placeholder={channel === "DIRECT" ? "Not needed" : ""} />}
          </Field>
          <Button type="submit" size="lg" className="col-span-2 mt-1" disabled={place.isPending}>
            {place.isPending ? "Sending…" : "Send to kitchen"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
