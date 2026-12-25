"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Tone } from "./page";

export interface Ticket {
  id: string;
  subject: string;
  priority: "LOW" | "NORMAL" | "HIGH";
  status: "OPEN" | "WAITING_ON_CUSTOMER" | "RESOLVED";
  updatedAt: string;
  restaurant?: { id: string; name: string };
  messages: { id: string; fromStaff: boolean; authorName: string; body: string; createdAt: string }[];
}
export const TICKET_STATUS: Record<Ticket["status"], { label: string; tone: Tone }> = {
  OPEN: { label: "Open", tone: "info" },
  WAITING_ON_CUSTOMER: { label: "Answered", tone: "warn" },
  RESOLVED: { label: "Solved", tone: "good" },
};

/** One support conversation, used by both the restaurant and the platform team. */
export function TicketThread({ ticket, staff, pending, onReply }: { ticket: Ticket; staff: boolean; pending: boolean; onReply: (body: string, done: () => void) => void }) {
  const [body, setBody] = useState("");
  return (
    <>
      <ul className="space-y-3">
        {ticket.messages.map((m) => {
          const mine = m.fromStaff === staff;
          return (
            <li key={m.id} className={cn("max-w-[85%] rounded-2xl px-4 py-3 text-sm", mine ? "ml-auto bg-accent text-accent-foreground" : "bg-muted")}>
              <p className="whitespace-pre-wrap">{m.body}</p>
              <p className="mt-1.5 text-xs opacity-70">{m.authorName}, {formatDateTime(m.createdAt)}</p>
            </li>
          );
        })}
      </ul>
      <form className="mt-4 space-y-2" onSubmit={(e) => { e.preventDefault(); onReply(body, () => setBody("")); }}>
        <Textarea aria-label="Reply" placeholder="Write a reply" rows={3} value={body} required onChange={(e) => setBody(e.target.value)} />
        <Button type="submit" disabled={pending || !body.trim()}>Send reply</Button>
      </form>
    </>
  );
}
