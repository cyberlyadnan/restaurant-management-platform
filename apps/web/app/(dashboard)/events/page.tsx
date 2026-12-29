"use client";

import type { EventStatusDto } from "@nodedr-restaurant/types";
import { CalendarCheck, MessageCircleQuestion, PartyPopper, Plus, Trophy, Wallet } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { EventEditor } from "@/components/events/event-editor";
import { EVENT_STATUS, eventTime, type EventRow } from "@/components/events/quotation";
import { FeatureGate } from "@/components/kit/feature-gate";
import { Segmented } from "@/components/kit/form";
import { Async, EmptyState, PageHeader, Panel, Pill, Stat, StatStrip } from "@/components/kit/page";
import { DataTable } from "@/components/kit/table";
import { Button } from "@/components/ui/button";
import { useBranchQuery } from "@/hooks/use-branch-api";
import { count, dayLabel, money } from "@/lib/format";

const COLUMNS: EventStatusDto[] = ["ENQUIRY", "QUOTED", "CONFIRMED"];
const EMPTY: Partial<Record<EventStatusDto, string>> = { ENQUIRY: "New calls and messages go here.", QUOTED: "Quotes waiting for a yes.", CONFIRMED: "Booked events." };

export default function EventsPage() {
  return (
    <FeatureGate feature="events">
      <Events />
    </FeatureGate>
  );
}

function Events() {
  const router = useRouter();
  const query = useBranchQuery<EventRow[]>("events", "/events");
  const [view, setView] = useState<"board" | "past">("board");
  const [adding, setAdding] = useState(false);
  return (
    <>
      <PageHeader title="Banquets & catering" description="Follow every enquiry from the first call to the final payment.">
        <Button onClick={() => setAdding(true)}><Plus /> New event</Button>
      </PageHeader>
      <Async query={query}>
        {(events) => {
          if (events.length === 0)
            return <Panel><EmptyState icon={PartyPopper} title="No events yet" action={<Button onClick={() => setAdding(true)}>Add the first enquiry</Button>}>Write a quote, send it by WhatsApp, and take the advance here.</EmptyState></Panel>;
          const booked = events.filter((e) => e.status === "CONFIRMED");
          const open = events.filter((e) => e.status === "ENQUIRY" || e.status === "QUOTED");
          const past = events.filter((e) => e.status === "COMPLETED" || e.status === "LOST").reverse();
          const decided = events.filter((e) => e.status !== "ENQUIRY" && e.status !== "QUOTED");
          const won = decided.filter((e) => e.status !== "LOST").length;
          return (
            <div className="space-y-5">
              <StatStrip>
                <Stat icon={CalendarCheck} label="Booked ahead" value={money(booked.reduce((s, e) => s + e.total, 0))}>{booked.length} events, {count(booked.reduce((s, e) => s + e.guests, 0))} guests</Stat>
                <Stat icon={Wallet} label="Still to collect" value={money(booked.reduce((s, e) => s + e.total - e.paid, 0))}>On booked events</Stat>
                <Stat icon={MessageCircleQuestion} label="Waiting for an answer" value={money(open.reduce((s, e) => s + e.total, 0))}>{open.length} enquiries and quotes</Stat>
                <Stat icon={Trophy} label="Quotes won" value={decided.length ? `${Math.round((won / decided.length) * 100)}%` : "–"}>{won} of {decided.length} decided</Stat>
              </StatStrip>
              <Segmented label="Show" value={view} onChange={setView} options={[{ value: "board", label: "Upcoming" }, { value: "past", label: `Past (${past.length})` }]} />
              {view === "board" ? (
                <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {COLUMNS.map((status) => {
                    const cards = events.filter((e) => e.status === status);
                    return (
                      <section key={status} className="rounded-2xl bg-muted p-3">
                        <h2 className="flex items-center justify-between px-1.5 pb-3 font-heading font-semibold">{EVENT_STATUS[status].label}<span className="text-sm font-normal text-muted-foreground tabular-nums">{cards.length}</span></h2>
                        {cards.length === 0 && <p className="px-1.5 pb-2 text-sm text-muted-foreground">{EMPTY[status]}</p>}
                        <ul className="space-y-2.5">{cards.map((event) => <li key={event.id}><EventCard event={event} /></li>)}</ul>
                      </section>
                    );
                  })}
                </div>
              ) : (
                <Panel flush>
                  <DataTable
                    rows={past}
                    rowKey={(e) => e.id}
                    onRowClick={(e) => router.push(`/events/${e.id}`)}
                    empty="Nothing finished yet."
                    columns={[
                      { key: "title", header: "Event", sort: (e) => e.title, cell: (e) => <><span className="font-medium">{e.title}</span><span className="block text-xs text-muted-foreground">{e.hostName}</span></> },
                      { key: "date", header: "Date", from: "sm", sort: (e) => e.eventDate, cell: (e) => dayLabel(e.eventDate) },
                      { key: "status", header: "Result", cell: (e) => <Pill tone={e.status === "COMPLETED" ? "good" : "neutral"}>{EVENT_STATUS[e.status].label}</Pill> },
                      { key: "guests", header: "Guests", align: "right", from: "md", sort: (e) => e.guests, cell: (e) => count(e.guests) },
                      { key: "total", header: "Value", align: "right", sort: (e) => e.total, cell: (e) => money(e.total) },
                    ]}
                  />
                </Panel>
              )}
            </div>
          );
        }}
      </Async>
      {adding && <EventEditor event={null} onClose={() => setAdding(false)} onSaved={(id) => router.push(`/events/${id}`)} />}
    </>
  );
}

function EventCard({ event: e }: { event: EventRow }) {
  const [, month, day] = e.eventDate.split("-");
  return (
    <Link href={`/events/${e.id}`} className="flex gap-3.5 rounded-xl bg-card p-3.5 shadow-card ring-1 ring-border transition-shadow hover:ring-primary/40">
      <span className="flex h-14 w-12 shrink-0 flex-col items-center justify-center rounded-lg bg-accent text-accent-foreground">
        <span className="font-heading text-xl leading-none font-semibold">{Number(day)}</span>
        <span className="mt-1 text-xs">{new Date(2000, Number(month) - 1).toLocaleDateString("en-IN", { month: "short" })}</span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{e.title}</span>
        <span className="block truncate text-sm text-muted-foreground">{[e.kind, `${count(e.guests)} guests`, eventTime(e)].filter(Boolean).join(", ")}</span>
        <span className="mt-2 flex flex-wrap items-center justify-between gap-x-3 text-sm">
          <span className="font-semibold tabular-nums">{e.total > 0 ? money(e.total) : "Not priced"}</span>
          {e.status === "CONFIRMED" && (e.paid >= e.total ? <Pill tone="good">Paid</Pill> : <span className="whitespace-nowrap text-muted-foreground">{money(e.total - e.paid)} due</span>)}
        </span>
      </span>
    </Link>
  );
}
