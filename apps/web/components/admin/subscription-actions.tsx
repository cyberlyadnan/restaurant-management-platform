"use client";

import type { SubscriptionPaymentMethod } from "@nodedr-restaurant/types";
import { useState } from "react";
import { Field } from "@/components/kit/form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { usePlatformAction, type AdminSubscription } from "@/hooks/use-platform";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import { MethodSelect } from "./shared";

/** Approve a waiting upgrade, or extend and cancel a running plan. */
export function SubscriptionActions({ subscription: sub }: { subscription: AdminSubscription }) {
  const [open, setOpen] = useState<"approve" | "extend" | "cancel" | null>(null);
  const [method, setMethod] = useState<SubscriptionPaymentMethod>("MANUAL_UPI");
  const [reference, setReference] = useState("");
  const [days, setDays] = useState("30");
  const [reason, setReason] = useState("");
  const path = `/platform/subscriptions/${sub.id}`;
  const close = { onSuccess: () => setOpen(null) };
  const approve = usePlatformAction(() => api.post(`${path}/approve`, { method, reference: reference || undefined }), "Plan is live");
  const extend = usePlatformAction(() => api.post(`${path}/extend`, { days: Number(days) }), "Plan extended");
  const cancel = usePlatformAction(() => api.post(`${path}/cancel`, { reason }), "Plan cancelled");
  const waiting = sub.status === "PENDING_PAYMENT";
  if (!waiting && !["ACTIVE", "TRIAL", "PAST_DUE", "EXPIRED"].includes(sub.status)) return null;
  const name = sub.restaurant?.name ?? "this restaurant";

  return (
    <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
      {waiting ? <Button size="sm" onClick={() => setOpen("approve")}>Payment received</Button> : <Button size="sm" variant="outline" onClick={() => setOpen("extend")}>Extend</Button>}
      <Button size="sm" variant="ghost" onClick={() => setOpen("cancel")}>{waiting ? "Decline" : "Cancel"}</Button>
      <Dialog open={!!open} onOpenChange={(next) => !next && setOpen(null)}>
        <DialogContent className="sm:max-w-md">
          {open === "approve" && (
            <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); approve.mutate(undefined, close); }}>
              <DialogHeader><DialogTitle>{money(Number(sub.amount))} from {name}</DialogTitle><DialogDescription>Starts {sub.plan.name} today, marks the invoice paid and ends the old plan.</DialogDescription></DialogHeader>
              <Field label="How did they pay?">{(id) => <MethodSelect id={id} value={method} onChange={setMethod} />}</Field>
              <Field label="Reference">{(id) => <Input id={id} placeholder="UTR or cheque number" maxLength={120} value={reference} onChange={(e) => setReference(e.target.value)} />}</Field>
              <DialogFooter><Button type="submit" disabled={approve.isPending}>Start {sub.plan.name}</Button></DialogFooter>
            </form>
          )}
          {open === "extend" && (
            <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); extend.mutate(undefined, close); }}>
              <DialogHeader><DialogTitle>Extend {name}</DialogTitle><DialogDescription>Adds free days to {sub.plan.name}. No invoice is made.</DialogDescription></DialogHeader>
              <Field label="Days">{(id) => <Input id={id} type="number" min="1" max="730" required value={days} onChange={(e) => setDays(e.target.value)} />}</Field>
              <DialogFooter><Button type="submit" disabled={extend.isPending}>Add {days || 0} days</Button></DialogFooter>
            </form>
          )}
          {open === "cancel" && (
            <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); cancel.mutate(undefined, close); }}>
              <DialogHeader><DialogTitle>{waiting ? "Decline this request?" : `Cancel ${sub.plan.name}?`}</DialogTitle><DialogDescription>{waiting ? "The unpaid invoice is voided. Their current plan carries on." : `${name} loses access to billing until a new plan starts.`}</DialogDescription></DialogHeader>
              <Field label="Reason">{(id) => <Input id={id} required value={reason} onChange={(e) => setReason(e.target.value)} />}</Field>
              <DialogFooter><Button type="button" variant="outline" onClick={() => setOpen(null)}>Keep it</Button><Button type="submit" variant="destructive" disabled={cancel.isPending}>{waiting ? "Decline request" : "Cancel plan"}</Button></DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
