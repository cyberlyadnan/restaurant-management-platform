"use client";

import type { ReceivedMethod } from "@nodedr-restaurant/types";
import { CreditCard, IdCard, IndianRupee, Plus, TicketPercent, Wallet } from "lucide-react";
import { useState } from "react";
import { FeatureGate } from "@/components/kit/feature-gate";
import { Field, NativeSelect, Segmented } from "@/components/kit/form";
import { Async, EmptyState, PageHeader, Panel, Pill, Stat, StatStrip } from "@/components/kit/page";
import { RECEIVED } from "@/components/kit/receive-money";
import { DataTable } from "@/components/kit/table";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { hasPermission, useCurrentUser } from "@/hooks/use-auth";
import { useBranchMutation, useBranchQuery } from "@/hooks/use-branch-api";
import { count, money } from "@/lib/format";
import { cn } from "@/lib/utils";
import { whatsappLink } from "@/lib/whatsapp";

interface Plan { id: string; name: string; price: number; validDays: number; discountPercent: number; maxDiscount: number | null; perks: string | null; isActive: boolean; members: number }
interface Member { id: string; plan: string; customer: { id: string; name: string | null; phone: string | null }; startsAt: string; endsAt: string; bills: number; spent: number; saved: number }
interface Overview { plans: Plan[]; members: Member[]; activeMembers: number; soldLast30: { count: number; amount: number }; discountGiven: number; memberSales: number }

const DAY = 86_400_000;
const daysLeft = (iso: string) => Math.ceil((Date.parse(iso) - Date.now()) / DAY);
const longDate = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const validity = (days: number) => (days === 365 ? "a year" : days === 30 ? "a month" : days % 365 === 0 ? `${days / 365} years` : days % 30 === 0 ? `${days / 30} months` : `${days} days`);

export default function MembershipsPage() {
  return (
    <FeatureGate feature="memberships">
      <Memberships />
    </FeatureGate>
  );
}

function Memberships() {
  const query = useBranchQuery<Overview>("memberships", "/memberships");
  const canEdit = hasPermission(useCurrentUser().data?.user, "offers.manage");
  const [editing, setEditing] = useState<Plan | "new" | null>(null);
  const [selling, setSelling] = useState(false);
  const onSale = query.data?.plans.filter((p) => p.isActive) ?? [];
  return (
    <>
      <PageHeader title="Memberships" description="Guests pay once and get a discount on every bill until the card runs out.">
        {canEdit && <Button variant="outline" onClick={() => setEditing("new")}><Plus /> New card</Button>}
        {onSale.length > 0 && <Button onClick={() => setSelling(true)}><CreditCard /> Sell a membership</Button>}
      </PageHeader>
      <Async query={query}>
        {(data) =>
          data.plans.length === 0 ? (
            <Panel><EmptyState icon={CreditCard} title="No membership cards yet" action={canEdit && <Button onClick={() => setEditing("new")}>Make the first card</Button>}>A ₹999 card with 10% off pays for itself in a few visits, and gives guests a reason to pick you.</EmptyState></Panel>
          ) : (
            <div className="space-y-5">
              <StatStrip>
                <Stat icon={IdCard} label="Members now" value={count(data.activeMembers)} />
                <Stat icon={IndianRupee} label="Sold in 30 days" value={money(data.soldLast30.amount)}>{data.soldLast30.count} cards</Stat>
                <Stat icon={Wallet} label="Members have spent" value={money(data.memberSales)}>On bills with a card</Stat>
                <Stat icon={TicketPercent} label="Discount given" value={money(data.discountGiven)} />
              </StatStrip>
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {data.plans.map((plan, i) => (
                  <li key={plan.id}>
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={() => setEditing(plan)}
                      className={cn("flex min-h-56 w-full flex-col justify-between gap-6 rounded-2xl p-6 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring", ["bg-sidebar text-white", "bg-brand-700 text-white", "bg-marigold-400 text-[#1c1203]"][i % 3], !plan.isActive && "opacity-55")}
                    >
                      <span className="flex w-full items-start justify-between gap-3">
                        <span className="font-heading text-2xl font-semibold">{plan.name}</span>
                        <span className="text-sm">{plan.isActive ? `${plan.members} ${plan.members === 1 ? "member" : "members"}` : "Off sale"}</span>
                      </span>
                      <span>
                        <span className="block font-heading text-4xl font-semibold tracking-tight">{plan.discountPercent}% off</span>
                        <span className="mt-1 block text-sm opacity-85">Every bill{plan.maxDiscount ? `, up to ${money(plan.maxDiscount)}` : ""}{plan.perks && `. ${plan.perks}`}</span>
                        <span className="mt-3 block text-sm font-medium">{money(plan.price)} for {validity(plan.validDays)}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <Panel title="Members" description="Cards ending soonest are first. Ask them to renew before they lapse." flush>
                <DataTable
                  rows={data.members}
                  rowKey={(m) => m.id}
                  empty="Nobody has bought a card yet."
                  columns={[
                    { key: "name", header: "Member", sort: (m) => m.customer.name ?? "", cell: (m) => <><span className="font-medium">{m.customer.name ?? "Guest"}</span><span className="block text-xs text-muted-foreground">{m.customer.phone}</span></> },
                    { key: "plan", header: "Card", from: "sm", cell: (m) => m.plan },
                    { key: "ends", header: "Valid until", sort: (m) => m.endsAt, cell: (m) => <Ends endsAt={m.endsAt} /> },
                    { key: "bills", header: "Bills", align: "right", from: "md", sort: (m) => m.bills, cell: (m) => m.bills },
                    { key: "spent", header: "Spent", align: "right", from: "md", sort: (m) => m.spent, cell: (m) => money(m.spent) },
                    { key: "saved", header: "Saved", align: "right", from: "lg", sort: (m) => m.saved, cell: (m) => money(m.saved) },
                    { key: "act", header: "", align: "right", cell: (m) => m.customer.phone && daysLeft(m.endsAt) <= 30 && <a target="_blank" rel="noreferrer" className={buttonVariants({ size: "sm", variant: "outline" })} href={whatsappLink(m.customer.phone, `Hello ${m.customer.name ?? ""}, your ${m.plan} membership ends on ${longDate(m.endsAt)}. You have saved ${money(m.saved)} with it so far. Shall we renew it on your next visit?`)}>Remind</a> },
                  ]}
                />
              </Panel>
            </div>
          )
        }
      </Async>
      {editing && <PlanDialog plan={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
      {selling && <SellDialog plans={onSale} onClose={() => setSelling(false)} />}
    </>
  );
}

function Ends({ endsAt }: { endsAt: string }) {
  const left = daysLeft(endsAt);
  return <span className="flex flex-wrap items-center gap-2">{longDate(endsAt)}{left <= 0 ? <Pill>Ended</Pill> : left <= 30 && <Pill tone="warn">{left} {left === 1 ? "day" : "days"} left</Pill>}</span>;
}

function PlanDialog({ plan, onClose }: { plan: Plan | null; onClose: () => void }) {
  const [isActive, setActive] = useState(plan?.isActive ?? true);
  const save = useBranchMutation<unknown>((body) => ({ method: plan ? "put" : "post", path: plan ? `/memberships/plans/${plan.id}` : "/memberships/plans", body }), { invalidates: ["memberships"], success: "Card saved" });
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{plan ? `Edit ${plan.name}` : "New membership card"}</DialogTitle>
          <DialogDescription>{plan ? "Changes also apply to people who already hold this card." : "One card covers one guest, found by their phone number."}</DialogDescription>
        </DialogHeader>
        <form
          className="grid grid-cols-2 gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const form = Object.fromEntries(new FormData(e.currentTarget));
            save.mutate({ ...form, maxDiscount: form.maxDiscount || null, isActive }, { onSuccess: onClose });
          }}
        >
          <Field label="Name" className="col-span-2">{(id) => <Input id={id} name="name" required minLength={2} maxLength={60} placeholder="Gold" defaultValue={plan?.name} />}</Field>
          <Field label="Price">{(id) => <Input id={id} name="price" type="number" min="0" required placeholder="999" defaultValue={plan?.price} />}</Field>
          <Field label="Valid for (days)">{(id) => <Input id={id} name="validDays" type="number" min="1" max="1830" required defaultValue={plan?.validDays ?? 365} />}</Field>
          <Field label="Discount (%)">{(id) => <Input id={id} name="discountPercent" type="number" min="1" max="100" step="any" required defaultValue={plan?.discountPercent ?? 10} />}</Field>
          <Field label="Most per bill">{(id) => <Input id={id} name="maxDiscount" type="number" min="1" placeholder="No limit" defaultValue={plan?.maxDiscount ?? ""} />}</Field>
          <Field label="Extras (optional)" className="col-span-2">{(id) => <Input id={id} name="perks" maxLength={200} placeholder="Free dessert on your birthday" defaultValue={plan?.perks ?? ""} />}</Field>
          {plan && <label className="col-span-2 flex items-center gap-3 text-sm font-medium"><Switch checked={isActive} onCheckedChange={setActive} /> On sale</label>}
          <Button type="submit" size="lg" className="col-span-2" disabled={save.isPending}>Save card</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function SellDialog({ plans, onClose }: { plans: Plan[]; onClose: () => void }) {
  const [planId, setPlanId] = useState(plans[0].id);
  const [method, setMethod] = useState<ReceivedMethod>("UPI");
  const plan = plans.find((p) => p.id === planId) ?? plans[0];
  const sell = useBranchMutation<unknown, { endsAt: string }>((body) => ({ method: "post", path: "/memberships", body }), { invalidates: ["memberships", "customers", "shifts"], success: (r) => `Membership active until ${longDate(r.endsAt)}` });
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Sell a membership</DialogTitle>
          <DialogDescription>If the guest already has a card, the new one starts when it ends.</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); sell.mutate({ ...Object.fromEntries(new FormData(e.currentTarget)), planId, method }, { onSuccess: onClose }); }}>
          <Field label="Card">{(id) => <NativeSelect id={id} value={planId} onChange={(e) => setPlanId(e.target.value)}>{plans.map((p) => <option key={p.id} value={p.id}>{p.name}, {money(p.price)} for {validity(p.validDays)}</option>)}</NativeSelect>}</Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Phone">{(id) => <Input id={id} name="phone" type="tel" required minLength={6} maxLength={20} autoFocus />}</Field>
            <Field label="Name">{(id) => <Input id={id} name="name" required maxLength={80} />}</Field>
          </div>
          <Segmented label="Paid by" className="grid w-full grid-cols-4" value={method} onChange={setMethod} options={RECEIVED} />
          <Button type="submit" size="lg" className="w-full" disabled={sell.isPending}>{sell.isPending ? "Saving…" : `Take ${money(plan.price)}`}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
