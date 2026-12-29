"use client";

import { Cake, MessageCircle, QrCode } from "lucide-react";
import { useState } from "react";
import { FeatureGate } from "@/components/kit/feature-gate";
import { NativeSelect } from "@/components/kit/form";
import { Async, PageHeader, Panel, Pill } from "@/components/kit/page";
import { DataTable } from "@/components/kit/table";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useBranch } from "@/hooks/use-branch";
import { useBranchMutation, useBranchQuery } from "@/hooks/use-branch-api";
import { useEntitlements } from "@/hooks/use-entitlements";
import { useSettings } from "@/hooks/use-settings";
import { count, money, timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import { whatsappLink } from "@/lib/whatsapp";

type Segment = "CHAMPION" | "REGULAR" | "NEW" | "AT_RISK" | "LOST";
interface Guest { id: string; name: string | null; phone: string | null; loyaltyPoints: number; lastContactedAt: string | null; visits: number; spent: number; averageBill: number; lastVisit: string; segment: Segment }
interface Occasion { id: string; name: string | null; phone: string | null; lastContactedAt: string | null; type: "BIRTHDAY" | "ANNIVERSARY"; inDays: number }
interface QrCheckInGuest { id: string; name: string | null; phone: string | null; birthday: string | null; lastQrCheckInAt: string | null; lastContactedAt: string | null }
interface Engagement { segments: { segment: Segment; count: number; spent: number }[]; guests: Guest[]; occasions: Occasion[]; qrCheckIns?: QrCheckInGuest[] }

const SEGMENTS: Record<Segment, { label: string; who: string; message: string }> = {
  AT_RISK: { label: "Slipping away", who: "Came often, not seen for over 30 days", message: "Hi {name}, it has been a while! We miss you at {restaurant}. Show this message on your next visit and dessert is on us." },
  CHAMPION: { label: "Best guests", who: "8 or more visits, here this month", message: "Hi {name}, thank you for being one of our favourite guests at {restaurant}. We would love for you to try our new dishes first." },
  REGULAR: { label: "Regulars", who: "3 or more visits, here this month", message: "Hi {name}, you have {points} points waiting at {restaurant}. Use them on your next bill!" },
  NEW: { label: "New guests", who: "One or two visits so far", message: "Hi {name}, thank you for visiting {restaurant}! We hope to see you again soon." },
  LOST: { label: "Lost", who: "Not seen for over 90 days", message: "Hi {name}, a lot has changed at {restaurant} since your last visit. Come back this week and enjoy 15% off." },
};
const ORDER: Segment[] = ["AT_RISK", "CHAMPION", "REGULAR", "NEW", "LOST"];

export default function EngagementPage() {
  return (
    <FeatureGate feature="engagement">
      <WinBack />
    </FeatureGate>
  );
}

function WinBack() {
  const { branchId } = useBranch();
  const { has } = useEntitlements();
  const { data: settings } = useSettings(branchId);
  const query = useBranchQuery<Engagement>("engagement", "/engagement");
  const offers = useBranchQuery<{ code: string; name: string; isActive: boolean }[]>("offers", "/offers", { enabled: has("offers") });
  const contacted = useBranchMutation<string>((id) => ({ method: "post", path: `/engagement/guests/${id}/contacted` }), { invalidates: ["engagement"] });
  const [segment, setSegment] = useState<Segment>("AT_RISK");
  const [drafts, setDrafts] = useState<Partial<Record<Segment, string>>>({});
  const [code, setCode] = useState("");
  const message = drafts[segment] ?? SEGMENTS[segment].message;

  const send = (guest: { id: string; name: string | null; phone: string | null; loyaltyPoints?: number }, template: string) => {
    const text = template
      .replaceAll("{name}", guest.name?.split(" ")[0] ?? "there")
      .replaceAll("{restaurant}", settings?.restaurant.name ?? "our restaurant")
      .replaceAll("{points}", String(guest.loyaltyPoints ?? 0));
    window.open(whatsappLink(guest.phone, code ? `${text} Use code ${code}.` : text), "_blank", "noopener");
    contacted.mutate(guest.id);
  };

  return (
    <>
      <PageHeader title="Win back" description="Guests worth a message this week. WhatsApp opens with the text ready; you press send." />
      <Async query={query} rows={8}>
        {(data) => {
          const guests = data.guests.filter((g) => g.segment === segment);
          return (
            <div className="space-y-5">
              {data.occasions.length > 0 && (
                <Panel title="Celebrating in the next two weeks" flush>
                  <ul className="scroll-slim flex gap-3 overflow-x-auto px-5 pt-1 pb-5">
                    {data.occasions.map((o) => (
                      <li key={o.id + o.type} className="flex w-60 shrink-0 items-center gap-3 rounded-xl bg-marigold-50 p-3 text-sm dark:bg-marigold-400/10">
                        <Cake className="size-5 shrink-0 text-marigold-600" strokeWidth={1.7} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{o.name ?? o.phone}</span>
                          <span className="block text-xs text-muted-foreground">{o.type === "BIRTHDAY" ? "Birthday" : "Anniversary"} {o.inDays === 0 ? "today" : o.inDays === 1 ? "tomorrow" : `in ${o.inDays} days`}</span>
                        </span>
                        <Button variant="outline" size="icon-sm" disabled={!o.phone} aria-label={`Message ${o.name ?? o.phone}`} onClick={() => send(o, `Hi {name}, happy ${o.type.toLowerCase()} from all of us at {restaurant}! Celebrate with us and the cake is our treat.`)}><MessageCircle /></Button>
                      </li>
                    ))}
                  </ul>
                </Panel>
              )}
              {(data.qrCheckIns?.length ?? 0) > 0 && (
                <Panel title="Recent QR table check-ins" description="Guests who scanned at a table and opted in for offers." flush>
                  <ul className="scroll-slim flex gap-3 overflow-x-auto px-5 pt-1 pb-5">
                    {data.qrCheckIns!.map((q) => (
                      <li key={q.id} className="flex w-64 shrink-0 items-center gap-3 rounded-xl bg-muted/60 p-3 text-sm ring-1 ring-border">
                        <QrCode className="size-5 shrink-0 text-primary" strokeWidth={1.7} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{q.name ?? q.phone}</span>
                          <span className="block text-xs text-muted-foreground">
                            {q.lastQrCheckInAt ? `Checked in ${timeAgo(q.lastQrCheckInAt)}` : q.phone}
                          </span>
                        </span>
                        <Button variant="outline" size="icon-sm" disabled={!q.phone} aria-label={`Send offer to ${q.name ?? q.phone}`} onClick={() => send(q, "Hi {name}, thank you for dining at {restaurant}! Enjoy this special offer on your next visit.")}><MessageCircle /></Button>
                      </li>
                    ))}
                  </ul>
                </Panel>
              )}
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-5" role="radiogroup" aria-label="Guest group">
                {ORDER.map((key) => {
                  const s = data.segments.find((x) => x.segment === key);
                  return (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      aria-checked={segment === key}
                      onClick={() => setSegment(key)}
                      className={cn("flex flex-col rounded-2xl bg-card p-4 text-left shadow-card ring-1 outline-none focus-visible:ring-2 focus-visible:ring-ring", segment === key ? "ring-2 ring-primary" : "ring-border hover:ring-primary/40")}
                    >
                      <span className="text-sm font-medium">{SEGMENTS[key].label}</span>
                      <span className="font-heading text-2xl font-semibold tabular-nums">{count(s?.count ?? 0)}</span>
                      <span className="mt-1 text-xs text-muted-foreground">{money(s?.spent ?? 0)} spent so far</span>
                    </button>
                  );
                })}
              </div>
              <div className="grid items-start gap-5 xl:grid-cols-[1fr_24rem]">
                <Panel title={SEGMENTS[segment].label} description={SEGMENTS[segment].who} flush>
                  <DataTable
                    key={segment}
                    rows={guests}
                    rowKey={(g) => g.id}
                    initialSort={{ key: "spent", desc: true }}
                    empty="Nobody in this group right now."
                    columns={[
                      { key: "name", header: "Guest", cell: (g) => <><span className="block font-medium">{g.name ?? "No name"}</span><span className="text-xs text-muted-foreground">{g.phone}</span></> },
                      { key: "last", header: "Last visit", from: "sm", sort: (g) => g.lastVisit, cell: (g) => timeAgo(g.lastVisit) },
                      { key: "visits", header: "Visits", align: "right", from: "md", sort: (g) => g.visits, cell: (g) => count(g.visits) },
                      { key: "spent", header: "Spent", align: "right", sort: (g) => g.spent, cell: (g) => money(g.spent) },
                      { key: "send", header: "", align: "right", cell: (g) =>
                        g.lastContactedAt && Date.now() - Date.parse(g.lastContactedAt) < 7 * 86_400_000 ? (
                          <Pill>Messaged {timeAgo(g.lastContactedAt)}</Pill>
                        ) : (
                          <Button size="sm" variant="outline" disabled={!g.phone} onClick={() => send(g, message)}><MessageCircle /> Message</Button>
                        ) },
                    ]}
                  />
                </Panel>
                <Panel title="Message" description="{name}, {restaurant} and {points} fill in for each guest." className="xl:sticky xl:top-24">
                  <Textarea aria-label="Message text" rows={6} value={message} onChange={(e) => setDrafts({ ...drafts, [segment]: e.target.value })} />
                  {has("offers") && (
                    <NativeSelect aria-label="Add an offer code" className="mt-3" value={code} onChange={(e) => setCode(e.target.value)}>
                      <option value="">No offer code</option>
                      {offers.data?.filter((o) => o.isActive).map((o) => <option key={o.code} value={o.code}>{o.code}, {o.name}</option>)}
                    </NativeSelect>
                  )}
                  <p className="mt-3 text-xs text-muted-foreground">Message only guests who agreed to hear from you.</p>
                </Panel>
              </div>
            </div>
          );
        }}
      </Async>
    </>
  );
}
