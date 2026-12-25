"use client";

import { MessageSquareHeart, Star } from "lucide-react";
import { useState } from "react";
import { FeatureGate } from "@/components/kit/feature-gate";
import { Segmented } from "@/components/kit/form";
import { Async, EmptyState, PageHeader, Panel, Pill } from "@/components/kit/page";
import { RangePicker, useDateRange } from "@/components/kit/range";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useBranchMutation, useBranchQuery } from "@/hooks/use-branch-api";
import { useSettings } from "@/hooks/use-settings";
import { useBranch } from "@/hooks/use-branch";
import { count, formatDateTime, money } from "@/lib/format";
import { cn } from "@/lib/utils";
import { whatsappLink } from "@/lib/whatsapp";

interface Entry {
  id: string;
  rating: number;
  food: number | null;
  service: number | null;
  ambience: number | null;
  comment: string | null;
  guestName: string | null;
  guestPhone: string | null;
  resolvedAt: string | null;
  resolvedNote: string | null;
  createdAt: string;
  order: { orderNumber: string; totalAmount: number } | null;
}
interface FeedbackData { count: number; average: number | null; food: number | null; service: number | null; ambience: number | null; needsReply: number; distribution: { stars: number; count: number }[]; list: Entry[] }

export default function FeedbackPage() {
  return (
    <FeatureGate feature="feedback">
      <Feedback />
    </FeatureGate>
  );
}

function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex", className)} role="img" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={cn("size-4", n <= Math.round(value) ? "fill-marigold-400 text-marigold-400" : "text-border")} />)}
    </span>
  );
}

function Feedback() {
  const range = useDateRange("month");
  const [show, setShow] = useState<"reply" | "all">("all");
  const query = useBranchQuery<FeedbackData>("feedback", "/feedback", { params: { ...range.range } });
  return (
    <>
      <PageHeader title="Feedback" description="Guests rate their visit from the digital bill. Low ratings come to you first.">
        <RangePicker state={range} />
      </PageHeader>
      <Async query={query} rows={6}>
        {(data) =>
          data.count === 0 ? (
            <Panel><EmptyState icon={MessageSquareHeart} title="No ratings in this period">Send the bill on WhatsApp after payment. The rating form is on it.</EmptyState></Panel>
          ) : (
            <div className="grid items-start gap-5 lg:grid-cols-[20rem_1fr]">
              <Panel className="lg:sticky lg:top-24">
                <p className="font-heading text-5xl font-semibold tracking-tight">{data.average?.toFixed(1)}</p>
                <Stars value={data.average ?? 0} className="mt-2" />
                <p className="mt-1 text-sm text-muted-foreground">{count(data.count)} ratings</p>
                <ul className="mt-5 space-y-2">
                  {[...data.distribution].sort((a, b) => b.stars - a.stars).map((d) => (
                    <li key={d.stars} className="flex items-center gap-3 text-sm">
                      <span className="w-3 text-muted-foreground">{d.stars}</span>
                      <span className="h-2 flex-1 rounded-full bg-chart-track"><span className="block h-full rounded-full bg-chart-2" style={{ width: `${(d.count / data.count) * 100}%` }} /></span>
                      <span className="w-6 text-right tabular-nums">{d.count}</span>
                    </li>
                  ))}
                </ul>
                <dl className="mt-5 grid grid-cols-3 gap-2 border-t pt-4 text-sm">
                  {([["Food", data.food], ["Service", data.service], ["Place", data.ambience]] as const).map(([label, value]) => (
                    <div key={label}><dt className="text-muted-foreground">{label}</dt><dd className="font-heading text-lg font-semibold">{value?.toFixed(1) ?? "—"}</dd></div>
                  ))}
                </dl>
              </Panel>
              <div>
                <Segmented label="Show" className="mb-3" value={show} onChange={setShow} options={[{ value: "all", label: "All" }, { value: "reply", label: `Needs a reply (${data.needsReply})` }]} />
                <ul className="space-y-3">
                  {data.list.filter((e) => show === "all" || (e.rating <= 3 && !e.resolvedAt)).map((e) => <FeedbackCard key={e.id} entry={e} />)}
                </ul>
              </div>
            </div>
          )
        }
      </Async>
    </>
  );
}

function FeedbackCard({ entry }: { entry: Entry }) {
  const { branchId } = useBranch();
  const { data: settings } = useSettings(branchId);
  const [note, setNote] = useState("");
  const resolve = useBranchMutation(() => ({ method: "post", path: `/feedback/${entry.id}/resolve`, body: { note } }), { invalidates: ["feedback"], success: "Marked as handled" });
  const low = entry.rating <= 3;
  const text = `Hello ${entry.guestName ?? ""}, this is ${settings?.restaurant.name ?? "the restaurant"}. We read your feedback and are sorry your visit fell short. We would like to make it right.`.replace("  ", " ");
  return (
    <li className="rounded-2xl bg-card p-5 shadow-card ring-1 ring-border">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Stars value={entry.rating} />
        <span className="font-medium">{entry.guestName ?? "Guest"}</span>
        <span className="text-sm text-muted-foreground">
          {formatDateTime(entry.createdAt)}{entry.order && `, bill #${entry.order.orderNumber.split("-").pop()} for ${money(Number(entry.order.totalAmount))}`}
        </span>
        {entry.resolvedAt && <Pill tone="good" className="ml-auto">Handled</Pill>}
      </div>
      {entry.comment && <p className="mt-3 text-[0.95rem] leading-relaxed">{entry.comment}</p>}
      {entry.resolvedNote && <p className="mt-2 text-sm text-muted-foreground">Your note: {entry.resolvedNote}</p>}
      {low && !entry.resolvedAt && (
        <form className="mt-4 flex flex-wrap gap-2 border-t pt-4" onSubmit={(e) => { e.preventDefault(); resolve.mutate(); }}>
          {entry.guestPhone && <a href={whatsappLink(entry.guestPhone, text)} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline" })}>Message on WhatsApp</a>}
          <Input aria-label="What did you do?" placeholder="What did you do about it?" value={note} onChange={(e) => setNote(e.target.value)} className="min-w-48 flex-1" />
          <Button type="submit" disabled={resolve.isPending}>Mark handled</Button>
        </form>
      )}
    </li>
  );
}
