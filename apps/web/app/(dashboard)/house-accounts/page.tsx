"use client";

import { houseAccountSchema } from "@nodedr-restaurant/types";
import { BookUser, CalendarDays, CircleAlert, Clock, IndianRupee, Plus } from "lucide-react";
import { useState } from "react";
import { Overdue, StatementSheet } from "@/components/house-accounts/statement";
import type { HouseAccount } from "@/components/house-accounts/types";
import { FeatureGate } from "@/components/kit/feature-gate";
import { Field } from "@/components/kit/form";
import { Async, EmptyState, PageHeader, Panel, Pill, Stat, StatStrip } from "@/components/kit/page";
import { ReceiveMoney } from "@/components/kit/receive-money";
import { DataTable } from "@/components/kit/table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useBranchMutation, useBranchQuery } from "@/hooks/use-branch-api";
import { money, timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

export default function HouseAccountsPage() {
  return (
    <FeatureGate feature="house_accounts">
      <HouseAccounts />
    </FeatureGate>
  );
}

function HouseAccounts() {
  const query = useBranchQuery<HouseAccount[]>("house-accounts", "/house-accounts");
  const [editing, setEditing] = useState<HouseAccount | "new" | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [receiving, setReceiving] = useState<HouseAccount | null>(null);
  const open = query.data?.find((a) => a.id === openId);
  return (
    <>
      <PageHeader title="House accounts" description="Companies and regulars who eat now and pay later. Choose Account at checkout to add a bill here.">
        <Button onClick={() => setEditing("new")}><Plus /> New account</Button>
      </PageHeader>
      <Async query={query}>
        {(accounts) => {
          if (accounts.length === 0)
            return <Panel><EmptyState icon={BookUser} title="No accounts yet" action={<Button onClick={() => setEditing("new")}>Open the first one</Button>}>Give the office next door one bill a month instead of twenty small ones.</EmptyState></Panel>;
          const sum = (pick: (a: HouseAccount) => number) => accounts.reduce((s, a) => s + pick(a), 0);
          const older = sum((a) => a.ageing.older);
          return (
            <div className="space-y-5">
              <StatStrip>
                <Stat icon={IndianRupee} label="Owed to you" value={money(sum((a) => Math.max(0, a.balance)))}>{accounts.filter((a) => a.balance > 0).length} accounts</Stat>
                <Stat icon={CalendarDays} label="Up to 30 days" value={money(sum((a) => a.ageing.days30))} />
                <Stat icon={Clock} label="31 to 60 days" value={money(sum((a) => a.ageing.days60))} />
                <Stat icon={CircleAlert} label="Over 60 days" value={<span className={cn(older > 0 && "text-destructive")}>{money(older)}</span>}>{older > 0 && "Call these first"}</Stat>
              </StatStrip>
              <Panel flush>
                <DataTable
                  rows={accounts}
                  rowKey={(a) => a.id}
                  onRowClick={(a) => setOpenId(a.id)}
                  initialSort={{ key: "balance", desc: true }}
                  columns={[
                    { key: "name", header: "Account", sort: (a) => a.name, cell: (a) => <><span className="font-medium">{a.name}</span>{!a.isActive && <Pill className="ml-2">Closed</Pill>}<span className="block text-xs text-muted-foreground">{a.contactName ?? a.phone}</span></> },
                    { key: "age", header: "Oldest bill", from: "sm", cell: (a) => <Overdue account={a} /> },
                    { key: "paid", header: "Last paid", from: "md", cell: (a) => <span className="text-muted-foreground">{a.lastPaidAt ? timeAgo(a.lastPaidAt) : "Never"}</span> },
                    { key: "limit", header: "Limit used", from: "lg", sort: (a) => (a.creditLimit ? a.balance / a.creditLimit : 0), cell: (a) => <LimitBar account={a} /> },
                    { key: "balance", header: "Owes", align: "right", sort: (a) => a.balance, cell: (a) => <span className="font-semibold">{money(a.balance)}</span> },
                    { key: "edit", header: "", align: "right", cell: (a) => <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); setEditing(a); }}>Edit</Button> },
                  ]}
                />
              </Panel>
            </div>
          );
        }}
      </Async>
      {open && <StatementSheet account={open} onClose={() => setOpenId(null)} onReceive={() => setReceiving(open)} />}
      {receiving && <ReceiveMoney title={`Payment from ${receiving.name}`} description={`Owes ${money(receiving.balance)}. The oldest bills are settled first.`} due={Math.max(0, receiving.balance)} path={`/house-accounts/${receiving.id}/payments`} invalidates={["house-accounts"]} onClose={() => setReceiving(null)} />}
      {editing && <AccountDialog account={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function LimitBar({ account: a }: { account: HouseAccount }) {
  if (!a.creditLimit) return <span className="text-muted-foreground">No limit</span>;
  const used = Math.min(1, Math.max(0, a.balance / a.creditLimit));
  return (
    <span className="flex items-center gap-2">
      <span className="h-1.5 w-20 overflow-hidden rounded-full bg-chart-track"><span className={cn("block h-full rounded-full", used > 0.9 ? "bg-destructive" : used > 0.7 ? "bg-chart-2" : "bg-chart-1")} style={{ width: `${used * 100}%` }} /></span>
      <span className="text-xs text-muted-foreground tabular-nums">of {money(a.creditLimit)}</span>
    </span>
  );
}

function AccountDialog({ account, onClose }: { account: HouseAccount | null; onClose: () => void }) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isActive, setActive] = useState(account?.isActive ?? true);
  const save = useBranchMutation<unknown>((body) => ({ method: account ? "put" : "post", path: account ? `/house-accounts/${account.id}` : "/house-accounts", body }), { invalidates: ["house-accounts"], success: "Account saved" });
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{account ? account.name : "New house account"}</DialogTitle>
          <DialogDescription>Bills on an account with a GSTIN are reported as B2B in your GST figures.</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            const form = Object.fromEntries(new FormData(e.currentTarget));
            const parsed = houseAccountSchema.safeParse({ ...form, creditLimit: form.creditLimit || null, isActive });
            if (!parsed.success) return setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
            save.mutate(parsed.data, { onSuccess: onClose });
          }}
        >
          <Field label="Company or person" error={errors.name} className="sm:col-span-2">{(id) => <Input id={id} name="name" required minLength={2} defaultValue={account?.name} />}</Field>
          <Field label="Contact person">{(id) => <Input id={id} name="contactName" defaultValue={account?.contactName ?? ""} />}</Field>
          <Field label="Phone" error={errors.phone}>{(id) => <Input id={id} name="phone" type="tel" defaultValue={account?.phone ?? ""} />}</Field>
          <Field label="GSTIN" error={errors.gstin}>{(id) => <Input id={id} name="gstin" maxLength={15} className="uppercase" defaultValue={account?.gstin ?? ""} />}</Field>
          <Field label="Credit limit" error={errors.creditLimit} hint="Checkout stops at this amount.">{(id) => <Input id={id} name="creditLimit" type="number" min="1" placeholder="No limit" defaultValue={account?.creditLimit ?? ""} />}</Field>
          <Field label="Billing address" className="sm:col-span-2">{(id) => <Input id={id} name="address" defaultValue={account?.address ?? ""} />}</Field>
          {account && <label className="flex items-center gap-3 text-sm font-medium sm:col-span-2"><Switch checked={isActive} onCheckedChange={setActive} /> Accepts new bills</label>}
          <Button type="submit" size="lg" className="sm:col-span-2" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save account"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
