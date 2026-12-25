"use client";

import type { KotStatusDto } from "@nodedr-restaurant/types";
import { Printer, Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { NEXT_STATUS, useReprintKot, useSetKotPriority, useUpdateKotStatus, type KotTicket } from "@/hooks/use-kds";
import { humanize } from "@/lib/format";
import { cn } from "@/lib/utils";

const ACTION: Partial<Record<KotStatusDto, string>> = {
  NEW: "Accept",
  ACCEPTED: "Start cooking",
  PREPARING: "Ready",
  READY: "Served",
};

export const LATE_AFTER = 18;
export const SLOW_AFTER = 10;
export const waited = (ticket: KotTicket, now: number) => Math.max(0, Math.floor((now - new Date(ticket.createdAt).getTime()) / 60_000));

/** Read from two metres away: place and minutes first, then the dishes. */
export function TicketCard({ ticket, branchId, now }: { ticket: KotTicket; branchId: string | null; now: number }) {
  const updateStatus = useUpdateKotStatus(branchId);
  const setPriority = useSetKotPriority(branchId);
  const reprint = useReprintKot(branchId);
  const next = NEXT_STATUS[ticket.status];
  const minutes = waited(ticket, now);
  const cooking = ticket.status !== "READY";
  const late = cooking && minutes >= LATE_AFTER;
  const slow = cooking && !late && minutes >= SLOW_AFTER;
  const table = ticket.order.table;

  return (
    <article className={cn("shrink-0 overflow-hidden rounded-xl bg-card ring-1 ring-border", late && "ring-2 ring-destructive")}>
      <header
        className={cn(
          "flex items-center justify-between gap-2 px-3.5 py-2.5",
          late ? "bg-destructive text-white dark:text-[#2a0905]" : slow ? "bg-marigold-400 text-[#1c1203]" : "bg-muted",
        )}
      >
        <div className="min-w-0">
          <h3 className="truncate font-heading text-lg leading-tight font-semibold">
            {table ? table.name || `Table ${table.number}` : humanize(ticket.order.type)}
          </h3>
          <p className="truncate text-xs opacity-80">
            #{ticket.ticketNumber.replace(/^\d{8}-/, "")}
            {ticket.station && ` · ${ticket.station.name}`}
          </p>
        </div>
        <p className="shrink-0 text-right font-heading text-2xl leading-none font-semibold tabular-nums">
          {minutes}
          <span className="ml-0.5 text-xs font-medium">min</span>
        </p>
      </header>

      {ticket.isPriority && (
        <p className="flex items-center gap-1.5 bg-foreground px-3.5 py-1 text-xs font-semibold text-background">
          <Star className="size-3 fill-current" /> Rush order
        </p>
      )}

      <ul className="space-y-2.5 px-3.5 py-3">
        {ticket.items.map(({ id, orderItem }) => (
          <li key={id} className="flex gap-2.5 text-base leading-snug">
            <span className="w-6 shrink-0 font-heading font-semibold tabular-nums">{orderItem.quantity}×</span>
            <div className="min-w-0 flex-1">
              <p className="font-medium break-words">{orderItem.nameSnapshot}</p>
              {orderItem.modifiers?.length > 0 && (
                <p className="text-sm text-muted-foreground">{orderItem.modifiers.map((m) => m.nameSnapshot).join(", ")}</p>
              )}
              {orderItem.kitchenNote && (
                <p className="mt-1 rounded-md bg-marigold-100 px-2 py-1 text-sm font-medium text-marigold-700 dark:bg-marigold-400/15 dark:text-marigold-300">
                  {orderItem.kitchenNote}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>

      <footer className="flex gap-1.5 px-3 pb-3">
        {next && (
          <Button size="lg" className="flex-1" disabled={updateStatus.isPending} onClick={() => updateStatus.mutate({ id: ticket.id, status: next })}>
            {ACTION[ticket.status]}
          </Button>
        )}
        <Button
          variant="outline"
          size="icon-lg"
          aria-pressed={ticket.isPriority}
          aria-label={ticket.isPriority ? "Remove rush" : "Mark as rush"}
          disabled={setPriority.isPending}
          onClick={() => setPriority.mutate({ id: ticket.id, isPriority: !ticket.isPriority })}
        >
          <Star className={cn(ticket.isPriority && "fill-marigold-400 text-marigold-500")} />
        </Button>
        <Button
          variant="outline"
          size="icon-lg"
          aria-label="Print ticket again"
          disabled={reprint.isPending}
          onClick={() =>
            reprint.mutate(ticket.id, {
              onSuccess: () => toast.success("Ticket sent to the printer"),
              onError: (error) => toast.error(error.message),
            })
          }
        >
          <Printer />
        </Button>
      </footer>
    </article>
  );
}
