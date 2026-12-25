"use client";

import { LifeBuoy, Plus } from "lucide-react";
import { useState } from "react";
import { Field, NativeSelect } from "@/components/kit/form";
import { Async, EmptyState, PageHeader, Panel, Pill } from "@/components/kit/page";
import { TICKET_STATUS, TicketThread, type Ticket } from "@/components/kit/ticket-thread";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useBranchMutation, useBranchQuery } from "@/hooks/use-branch-api";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

export default function SupportPage() {
  const query = useBranchQuery<Ticket[]>("tickets", "/support/tickets", { refetchInterval: 30_000 });
  const [picked, setPicked] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const reply = useBranchMutation<{ id: string; body: string }>(({ id, body }) => ({ method: "post", path: `/support/tickets/${id}/replies`, body: { body } }), { invalidates: ["tickets"] });
  return (
    <>
      <PageHeader title="Help" description="Ask our team. Replies arrive here.">
        <Button onClick={() => setAsking(true)}><Plus /> Ask a question</Button>
      </PageHeader>
      <Async query={query}>
        {(tickets) => {
          const open = tickets.find((t) => t.id === picked) ?? tickets[0];
          if (!open) return <Panel><EmptyState icon={LifeBuoy} title="No questions yet" action={<Button onClick={() => setAsking(true)}>Ask a question</Button>}>Printer trouble, a billing doubt, a feature you need: write to us.</EmptyState></Panel>;
          return (
            <div className="grid items-start gap-5 lg:grid-cols-[20rem_1fr]">
              <ul className="overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-border">
                {tickets.map((t) => (
                  <li key={t.id} className="border-b last:border-0">
                    <button type="button" aria-current={t.id === open.id} onClick={() => setPicked(t.id)} className={cn("w-full px-4 py-3 text-left hover:bg-muted", t.id === open.id && "bg-accent")}>
                      <span className="block truncate text-sm font-medium">{t.subject}</span>
                      <span className="mt-1.5 flex items-center justify-between text-xs text-muted-foreground"><Pill tone={TICKET_STATUS[t.status].tone}>{TICKET_STATUS[t.status].label}</Pill>{timeAgo(t.updatedAt)}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <Panel title={open.subject}>
                <TicketThread key={open.id} ticket={open} staff={false} pending={reply.isPending} onReply={(body, done) => reply.mutate({ id: open.id, body }, { onSuccess: done })} />
              </Panel>
            </div>
          );
        }}
      </Async>
      {asking && <AskDialog onClose={() => setAsking(false)} />}
    </>
  );
}

function AskDialog({ onClose }: { onClose: () => void }) {
  const ask = useBranchMutation<unknown>((body) => ({ method: "post", path: "/support/tickets", body }), { invalidates: ["tickets"], success: "Sent. We will reply here." });
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Ask a question</DialogTitle>
          <DialogDescription>Say what you were doing and what happened.</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); ask.mutate(Object.fromEntries(new FormData(e.currentTarget)), { onSuccess: onClose }); }}>
          <Field label="Subject">{(id) => <Input id={id} name="subject" required minLength={3} maxLength={140} />}</Field>
          <Field label="How urgent is it?">{(id) => <NativeSelect id={id} name="priority" defaultValue="NORMAL"><option value="LOW">Whenever you can</option><option value="NORMAL">Normal</option><option value="HIGH">Service is stopped</option></NativeSelect>}</Field>
          <Field label="Details">{(id) => <Textarea id={id} name="body" required minLength={3} maxLength={4000} rows={5} />}</Field>
          <Button type="submit" size="lg" className="w-full" disabled={ask.isPending}>{ask.isPending ? "Sending…" : "Send"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
