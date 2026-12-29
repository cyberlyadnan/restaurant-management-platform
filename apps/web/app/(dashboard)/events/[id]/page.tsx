"use client";

import type { EventStatusDto } from "@nodedr-restaurant/types";
import { ArrowLeft, Copy, Pencil, Phone, Printer, Send } from "lucide-react";
import Link from "next/link";
import { use, useState } from "react";
import { toast } from "sonner";
import { EventEditor } from "@/components/events/event-editor";
import { EVENT_STATUS, eventDay, eventTime, QuoteTable, type EventDetail } from "@/components/events/quotation";
import { FeatureGate } from "@/components/kit/feature-gate";
import { Async, PageHeader, Panel, Pill } from "@/components/kit/page";
import { PrintSheet } from "@/components/kit/print-sheet";
import { RECEIVED, ReceiveMoney } from "@/components/kit/receive-money";
import { Button, buttonVariants } from "@/components/ui/button";
import { useBranch } from "@/hooks/use-branch";
import { useBranchMutation, useBranchQuery } from "@/hooks/use-branch-api";
import { useSettings } from "@/hooks/use-settings";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { whatsappLink } from "@/lib/whatsapp";
import { copyText } from "@/lib/copy";

export default function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <FeatureGate feature="events">
      <EventView id={id} />
    </FeatureGate>
  );
}

function EventView({ id }: { id: string }) {
  const query = useBranchQuery<EventDetail>("events", `/events/${id}`);
  return <Async query={query}>{(event) => <Detail event={event} />}</Async>;
}

function Detail({ event: e }: { event: EventDetail }) {
  const { branchId } = useBranch();
  const { data: settings } = useSettings(branchId);
  const [open, setOpen] = useState<"edit" | "pay" | "print" | null>(null);
  const setStatus = useBranchMutation<EventStatusDto>((status) => ({ method: "patch", path: `/events/${e.id}/status`, body: { status } }), { invalidates: ["events"] });
  const status = EVENT_STATUS[e.status];
  const due = Math.max(0, Math.round((e.total - e.paid) * 100) / 100);
  const live = e.status !== "LOST" && e.status !== "COMPLETED";
  const priced = e.total > 0;
  const link = `${window.location.origin}/quote/${e.publicToken}`;
  const message = `Hello ${e.hostName}, here is our quotation for ${e.title} on ${eventDay(e.eventDate)}: ${link}`;
  // Sharing an enquiry is what turns it into a quote; until then its link stays closed.
  const share = () => e.status === "ENQUIRY" && setStatus.mutate("QUOTED");

  return (
    <>
      <Link href="/events" className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Banquets & catering</Link>
      <PageHeader title={e.title} description={[eventDay(e.eventDate), eventTime(e), e.venue].filter(Boolean).join(", ")}>
        <Button variant="outline" onClick={() => setOpen("edit")}><Pencil /> Edit</Button>
        <Button variant="outline" disabled={!priced} onClick={() => setOpen("print")}><Printer /> Print</Button>
        {live && priced && <a href={whatsappLink(e.hostPhone, message)} target="_blank" rel="noreferrer" onClick={share} className={buttonVariants({})}><Send /> Send quotation</a>}
      </PageHeader>
      <div className="grid items-start gap-5 xl:grid-cols-[1fr_22rem]">
        <Panel title="Quotation" description={`${e.kind} for ${e.guests} guests`} action={<Pill tone={status.tone}>{status.label}</Pill>}>
          {e.lines.length > 0 ? <QuoteTable quote={e} /> : <p className="py-6 text-center text-sm text-muted-foreground">Nothing is priced yet. Edit the event to add items.</p>}
          {e.terms && <p className="mt-6 border-t pt-4 text-sm whitespace-pre-line text-muted-foreground">{e.terms}</p>}
        </Panel>
        <div className="space-y-5">
          <Panel title={due > 0 ? `${formatCurrency(due)} to collect` : priced ? "Fully paid" : "Payments"}>
            {priced && (
              <div className="h-2 overflow-hidden rounded-full bg-chart-track" role="img" aria-label={`${formatCurrency(e.paid)} of ${formatCurrency(e.total)} received`}>
                <div className="h-full rounded-full bg-chart-1" style={{ width: `${Math.min(100, (e.paid / e.total) * 100)}%` }} />
              </div>
            )}
            <ul className="mt-3 divide-y text-sm">
              {e.payments.map((p) => (
                <li key={p.id} className="flex justify-between gap-3 py-2.5">
                  <span>{RECEIVED.find((r) => r.value === p.method)?.label}{p.note && `, ${p.note}`}<span className="block text-xs text-muted-foreground">{formatDateTime(p.createdAt)}{p.createdBy && `, ${p.createdBy.name}`}</span></span>
                  <span className="font-medium tabular-nums">{formatCurrency(p.amount)}</span>
                </li>
              ))}
            </ul>
            {due > 0 && e.status !== "LOST" && <Button className="mt-3 w-full" onClick={() => setOpen("pay")}>{e.payments.length ? "Receive payment" : "Take the advance"}</Button>}
          </Panel>
          <Panel title="Host">
            <p className="font-medium">{e.hostName}</p>
            <a href={`tel:${e.hostPhone}`} className="mt-1 flex items-center gap-2 text-sm text-primary"><Phone className="size-4" /> {e.hostPhone}</a>
            {e.hostEmail && <a href={`mailto:${e.hostEmail}`} className="mt-1 block text-sm text-primary">{e.hostEmail}</a>}
            <p className="mt-3 text-sm text-muted-foreground">{e.acceptedAt ? `Accepted the quotation on ${formatDateTime(e.acceptedAt)}.` : e.status === "ENQUIRY" ? "The quotation has not been sent yet." : "Has not accepted online yet."}</p>
            {live && priced && (
              <Button variant="outline" size="sm" className="mt-3" onClick={() => { share(); copyText(link).then(() => toast.success("Link copied"), () => toast.error("Could not copy the link")); }}><Copy /> Copy the link</Button>
            )}
          </Panel>
          {e.notes && <Panel title="Notes for your team"><p className="text-sm whitespace-pre-line">{e.notes}</p></Panel>}
          <div className="flex flex-wrap gap-2">
            {e.status === "QUOTED" && <Button variant="outline" onClick={() => setStatus.mutate("CONFIRMED")}>Mark confirmed</Button>}
            {e.status === "CONFIRMED" && <Button variant="outline" onClick={() => setStatus.mutate("COMPLETED")}>Event is done</Button>}
            {live && <Button variant="ghost" onClick={() => setStatus.mutate("LOST")}>{e.status === "CONFIRMED" ? "Cancelled by host" : "Mark as lost"}</Button>}
            {!live && <Button variant="ghost" onClick={() => setStatus.mutate(e.paid > 0 ? "CONFIRMED" : "ENQUIRY")}>Reopen</Button>}
          </div>
        </div>
      </div>
      {open === "edit" && <EventEditor event={e} onClose={() => setOpen(null)} />}
      {open === "pay" && <ReceiveMoney title={e.payments.length ? "Receive payment" : "Take the advance"} description={`${formatCurrency(due)} is due from ${e.hostName}.`} due={due} path={`/events/${e.id}/payments`} invalidates={["events"]} onClose={() => setOpen(null)} />}
      {open === "print" && settings && (
        <PrintSheet page="210mm 297mm" onDone={() => setOpen(null)}>
          <div className={cn("bg-white text-black")} style={{ width: "210mm", padding: "18mm", fontSize: "10.5pt", lineHeight: 1.45 }}>
            <div className="flex justify-between gap-10">
              <div>
                <p style={{ fontFamily: "var(--font-display)", fontSize: "20pt", fontWeight: 700 }}>{settings.restaurant.name}</p>
                <p>{[settings.branch.address, settings.branch.phone].filter(Boolean).join(", ")}</p>
                {settings.branch.gstNumber && <p>GSTIN {settings.branch.gstNumber}</p>}
              </div>
              <p style={{ fontSize: "15pt", fontWeight: 600 }}>Quotation</p>
            </div>
            <div className="flex justify-between gap-10" style={{ margin: "10mm 0 8mm" }}>
              <div><p className="font-semibold">{e.hostName}</p><p>{e.hostPhone}</p></div>
              <div className="text-right"><p className="font-semibold">{e.title}</p><p>{eventDay(e.eventDate)}{eventTime(e) && `, ${eventTime(e)}`}</p><p>{e.guests} guests{e.venue && `, ${e.venue}`}</p></div>
            </div>
            <QuoteTable quote={e} />
            {e.terms && <p className="whitespace-pre-line" style={{ marginTop: "10mm", fontSize: "9pt" }}>{e.terms}</p>}
          </div>
        </PrintSheet>
      )}
    </>
  );
}
