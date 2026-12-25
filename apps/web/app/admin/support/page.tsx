"use client";

import { LifeBuoy } from "lucide-react";
import { useState } from "react";
import { Segmented } from "@/components/kit/form";
import { Async, EmptyState, PageHeader, Panel, Pill } from "@/components/kit/page";
import { TICKET_STATUS, TicketThread, type Ticket } from "@/components/kit/ticket-thread";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { usePlatformAction, usePlatformQuery } from "@/hooks/use-platform";
import { api } from "@/lib/api";
import { timeAgo } from "@/lib/format";

export default function SupportPage() {
  const query = usePlatformQuery<Ticket[]>("tickets");
  const [view, setView] = useState<"open" | "all">("open");
  const [openId, setOpenId] = useState<string | null>(null);
  const reply = usePlatformAction(({ id, ...dto }: { id: string; body: string; status?: Ticket["status"] }) => api.post(`/platform/tickets/${id}/replies`, dto), "Reply sent");
  const ticket = query.data?.find((t) => t.id === openId);
  return (
    <>
      <PageHeader title="Support" description="Questions restaurants send from their Help page."><Segmented label="Show" value={view} onChange={setView} options={[{ value: "open", label: "Not solved" }, { value: "all", label: "All" }]} /></PageHeader>
      <Panel flush bodyClassName="pt-0">
        <Async query={query}>
          {(all) => {
            const rows = all.filter((t) => view === "all" || t.status !== "RESOLVED");
            if (rows.length === 0) return <EmptyState icon={LifeBuoy} title="Nothing waiting">New questions appear here.</EmptyState>;
            return (
              <ul className="divide-y">
                {rows.map((t) => (
                  <li key={t.id}>
                    <button type="button" onClick={() => setOpenId(t.id)} className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 px-5 py-4 text-left hover:bg-muted/60">
                      <span className="min-w-52 flex-1"><span className="block font-medium">{t.subject}</span><span className="block text-sm text-muted-foreground">{t.restaurant?.name}, {timeAgo(t.updatedAt)}</span></span>
                      {t.priority === "HIGH" && <Pill tone="bad">Urgent</Pill>}
                      <Pill tone={TICKET_STATUS[t.status].tone}>{TICKET_STATUS[t.status].label}</Pill>
                    </button>
                  </li>
                ))}
              </ul>
            );
          }}
        </Async>
      </Panel>
      <Sheet open={!!ticket} onOpenChange={(open) => !open && setOpenId(null)}>
        <SheetContent className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-lg">
          {ticket && (
            <>
              <SheetHeader><SheetTitle className="font-heading text-xl">{ticket.subject}</SheetTitle><SheetDescription>{ticket.restaurant?.name}</SheetDescription></SheetHeader>
              <div className="scroll-slim min-h-0 flex-1 overflow-y-auto px-4 pb-6">
                <TicketThread ticket={ticket} staff pending={reply.isPending} onReply={(body, done) => reply.mutate({ id: ticket.id, body }, { onSuccess: done })} />
                {ticket.status !== "RESOLVED" && <Button variant="outline" className="mt-3" disabled={reply.isPending} onClick={() => reply.mutate({ id: ticket.id, body: "Marking this as solved. Write back if it happens again.", status: "RESOLVED" })}>Mark as solved</Button>}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
