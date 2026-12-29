"use client";

import { ArrowLeft, CalendarDays, IndianRupee, MessageCircle, Star, Wallet } from "lucide-react";
import Link from "next/link";
import { use } from "react";
import { FeatureGate } from "@/components/kit/feature-gate";
import { Async, PageHeader, Panel, Stat, StatStrip } from "@/components/kit/page";
import { DataTable } from "@/components/kit/table";
import { buttonVariants } from "@/components/ui/button";
import { useBranch } from "@/hooks/use-branch";
import { useCustomer, type CustomerDetail } from "@/hooks/use-customers";
import { count, formatCurrency, formatDateTime, money, timeAgo } from "@/lib/format";
import { whatsappLink } from "@/lib/whatsapp";

const day = (value: string | null) => (value ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "long" }) : null);

export default function GuestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { branchId } = useBranch();
  const query = useCustomer(branchId, id);
  return (
    <FeatureGate feature="crm">
      <Link href="/customers" className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Guests</Link>
      <Async query={query}>{(guest) => <Guest guest={guest} />}</Async>
    </FeatureGate>
  );
}

function Guest({ guest }: { guest: CustomerDetail }) {
  const spent = guest.orders.reduce((sum, o) => sum + Number(o.totalAmount), 0);
  const facts = [
    ["Allergies", guest.allergies],
    ["Birthday", day(guest.birthday)],
    ["Anniversary", day(guest.anniversary)],
    ["Address", guest.address],
    ["Notes", guest.notes],
  ].filter(([, value]) => value);
  return (
    <>
      <PageHeader title={guest.name ?? "Guest"} description={[guest.phone, guest.email].filter(Boolean).join(", ") || "No contact details"}>
        {guest.phone && <a href={whatsappLink(guest.phone, `Hello ${guest.name ?? ""}`.trim())} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline" })}><MessageCircle /> WhatsApp</a>}
      </PageHeader>
      <div className="space-y-5">
        <StatStrip>
          <Stat icon={IndianRupee} label="Recent spend" value={money(spent)}>over {guest.orders.length} {guest.orders.length === 1 ? "bill" : "bills"}</Stat>
          <Stat icon={CalendarDays} label="Last visit" value={guest.orders[0] ? timeAgo(guest.orders[0].billedAt) : "—"} />
          <Stat icon={Star} label="Points" value={count(guest.loyaltyPoints)} />
          <Stat icon={Wallet} label="Store credit" value={money(Number(guest.walletBalance))} />
        </StatStrip>
        <div className="grid items-start gap-5 lg:grid-cols-[2fr_1fr]">
          <Panel flush title="Bills">
            <DataTable
              rows={guest.orders}
              rowKey={(o) => o.id}
              empty="No paid bills yet."
              columns={[
                { key: "number", header: "Bill", cell: (o) => <span className="font-medium">#{o.orderNumber.split("-").pop()}</span> },
                { key: "date", header: "When", cell: (o) => formatDateTime(o.billedAt) },
                { key: "total", header: "Total", align: "right", cell: (o) => formatCurrency(o.totalAmount) },
              ]}
            />
          </Panel>
          <div className="space-y-5">
            {facts.length > 0 && (
              <Panel title="Good to know">
                <dl className="space-y-3 text-sm">{facts.map(([label, value]) => <div key={label}><dt className="text-muted-foreground">{label}</dt><dd className={label === "Allergies" ? "font-medium text-destructive" : ""}>{value}</dd></div>)}</dl>
              </Panel>
            )}
            {guest.giftCards.length > 0 && (
              <Panel title="Gift cards">
                <ul className="space-y-2 text-sm">{guest.giftCards.map((card) => <li key={card.id} className="flex justify-between gap-3"><span className="font-mono">{card.code}</span><span className="tabular-nums">{formatCurrency(card.balance)} left</span></li>)}</ul>
              </Panel>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
