"use client";

import type { KotStatusDto } from "@nodedr-restaurant/types";
import { Maximize2, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PerformanceWidget } from "@/components/kds/performance-widget";
import { LATE_AFTER, TicketCard, waited } from "@/components/kds/ticket-card";
import { Segmented } from "@/components/kit/form";
import { Async, Pill } from "@/components/kit/page";
import { Button } from "@/components/ui/button";
import { useBranch } from "@/hooks/use-branch";
import { useKdsTickets, type KotTicket } from "@/hooks/use-kds";
import { playNotificationFeedback } from "@/lib/notification-feedback";

const COLUMNS: { status: KotStatusDto; label: string; empty: string }[] = [
  { status: "NEW", label: "New", empty: "New orders land here." },
  { status: "ACCEPTED", label: "Accepted", empty: "Accepted, not started." },
  { status: "PREPARING", label: "Cooking", empty: "Nothing on the fire." },
  { status: "READY", label: "Ready", empty: "Nothing waiting to go out." },
];

export default function KdsPage() {
  const { branchId } = useBranch();
  const query = useKdsTickets(branchId);
  const [station, setStation] = useState("ALL");
  const [sound, setSound] = useState(true);
  const screen = useRef<HTMLDivElement>(null);

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, []);

  // Chime when a ticket arrives that this screen has not shown before.
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!query.data) return;
    const ids = query.data.map((t) => t.id);
    if (seen.current && sound && ids.some((id) => !seen.current!.has(id))) playNotificationFeedback();
    seen.current = new Set(ids);
  }, [query.data, sound]);

  const all = query.data ?? [];
  const stations = [...new Map(all.flatMap((t) => (t.station ? [[t.station.id, t.station.name] as const] : [])))];
  const tickets = station === "ALL" ? all : all.filter((t) => t.station?.id === station);
  const late = tickets.filter((t) => t.status !== "READY" && waited(t, now) >= LATE_AFTER).length;

  return (
    <div ref={screen} className="flex min-h-full flex-col gap-4 bg-background [&:fullscreen]:overflow-y-auto [&:fullscreen]:p-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Kitchen</h1>
        {late > 0 && <Pill tone="bad">{late} running late</Pill>}
        {stations.length > 1 && (
          <Segmented
            label="Station"
            value={station}
            onChange={setStation}
            options={[{ value: "ALL", label: `All ${all.length}` }, ...stations.map(([value, label]) => ({ value, label }))]}
          />
        )}
        <PerformanceWidget branchId={branchId} />
        <div className="ml-auto flex gap-2">
          <Button variant="outline" size="icon" aria-pressed={sound} aria-label={sound ? "Mute new ticket sound" : "Play a sound for new tickets"} onClick={() => setSound(!sound)}>
            {sound ? <Volume2 /> : <VolumeX />}
          </Button>
          <Button
            variant="outline"
            onClick={() => (document.fullscreenElement ? document.exitFullscreen() : screen.current?.requestFullscreen?.())}
          >
            <Maximize2 /> Full screen
          </Button>
        </div>
      </div>
      <Async query={query}>
        {() => (
          <div className="grid flex-1 grid-cols-1 items-start gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {COLUMNS.map((column) => (
              <Column key={column.status} {...column} tickets={tickets.filter((t) => t.status === column.status)} branchId={branchId} now={now} />
            ))}
          </div>
        )}
      </Async>
    </div>
  );
}

function Column({ label, empty, tickets, branchId, now }: { label: string; empty: string; tickets: KotTicket[]; branchId: string | null; now: number }) {
  return (
    <section className="min-w-0">
      <h2 className="mb-2 flex items-baseline justify-between px-1 font-heading text-base font-semibold">
        {label} <span className="text-muted-foreground tabular-nums">{tickets.length}</span>
      </h2>
      <div className="flex flex-col gap-3">
        {tickets.map((ticket) => (
          <TicketCard key={ticket.id} ticket={ticket} branchId={branchId} now={now} />
        ))}
        {tickets.length === 0 && (
          <p className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground max-sm:hidden">{empty}</p>
        )}
      </div>
    </section>
  );
}
