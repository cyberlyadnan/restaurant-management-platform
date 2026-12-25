"use client";

import { Megaphone, Trash2 } from "lucide-react";
import { useState } from "react";
import { Field, NativeSelect } from "@/components/kit/form";
import { Async, EmptyState, PageHeader, Panel } from "@/components/kit/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { usePlatformAction, usePlatformQuery } from "@/hooks/use-platform";
import { api } from "@/lib/api";
import { shortDate } from "@/components/admin/shared";

type Level = "INFO" | "SUCCESS" | "WARNING";
interface Announcement { id: string; title: string; body: string; level: Level; isActive: boolean; endsAt: string | null; createdAt: string }
const EMPTY = { title: "", body: "", level: "INFO" as Level, endsAt: "" };

export default function AnnouncementsPage() {
  const query = usePlatformQuery<Announcement[]>("announcements");
  const [form, setForm] = useState(EMPTY);
  const publish = usePlatformAction(() => api.post("/platform/announcements", { ...form, endsAt: form.endsAt || null, isActive: true }), "Every restaurant can see it now");
  const change = usePlatformAction((a: Announcement) => api.put(`/platform/announcements/${a.id}`, { title: a.title, body: a.body, level: a.level, endsAt: a.endsAt, isActive: a.isActive }), "Saved");
  const remove = usePlatformAction((id: string) => api.delete(`/platform/announcements/${id}`), "Deleted");
  return (
    <>
      <PageHeader title="Announcements" description="One line across the top of every restaurant's screen, until they close it." />
      <div className="grid items-start gap-5 lg:grid-cols-[2fr_3fr]">
        <Panel title="New announcement">
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); publish.mutate(undefined, { onSuccess: () => setForm(EMPTY) }); }}>
            <Field label="Headline">{(id) => <Input id={id} required minLength={3} maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />}</Field>
            <Field label="Message">{(id) => <Textarea id={id} required minLength={3} maxLength={600} rows={3} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />}</Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Kind">{(id) => <NativeSelect id={id} value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value as Level })}><option value="INFO">News</option><option value="SUCCESS">Good news</option><option value="WARNING">Warning</option></NativeSelect>}</Field>
              <Field label="Show until" hint="Empty means until you stop it">{(id) => <Input id={id} type="date" value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} />}</Field>
            </div>
            <Button type="submit" disabled={publish.isPending}>Publish to everyone</Button>
          </form>
        </Panel>
        <Panel flush title="Sent">
          <Async query={query}>
            {(rows) =>
              rows.length === 0 ? <EmptyState icon={Megaphone} title="Nothing sent yet" /> : (
                <ul className="divide-y">
                  {rows.map((a) => (
                    <li key={a.id} className="flex items-start gap-4 px-5 py-4">
                      <div className="min-w-0 flex-1"><p className="font-medium">{a.title}</p><p className="text-sm text-muted-foreground">{a.body}</p><p className="mt-1 text-xs text-muted-foreground">{shortDate(a.createdAt)}{a.endsAt && `, until ${shortDate(a.endsAt)}`}</p></div>
                      <Switch aria-label={`${a.title} showing`} checked={a.isActive} onCheckedChange={(isActive) => change.mutate({ ...a, isActive })} />
                      <Button variant="ghost" size="icon" aria-label={`Delete ${a.title}`} onClick={() => confirm("Delete this announcement?") && remove.mutate(a.id)}><Trash2 /></Button>
                    </li>
                  ))}
                </ul>
              )
            }
          </Async>
        </Panel>
      </div>
    </>
  );
}
