"use client";

import { Clock, Delete, Percent, UserCheck, Wallet } from "lucide-react";
import { useState } from "react";
import { FeatureGate } from "@/components/kit/feature-gate";
import { Async, PageHeader, Panel, Pill, Stat, StatStrip } from "@/components/kit/page";
import { RangePicker, useDateRange } from "@/components/kit/range";
import { DataTable } from "@/components/kit/table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useBranchMutation, useBranchQuery } from "@/hooks/use-branch-api";
import { count, formatDateTime, formatTime, humanize, money } from "@/lib/format";
import { cn } from "@/lib/utils";

interface Person { id: string; name: string; role: string; hasPin: boolean; hourlyRate: number | null; clockedInAt: string | null; hours: number; cost: number | null }
interface Attendance { people: Person[]; entries: { id: string; name: string; clockIn: string; clockOut: string | null; hours: number }[]; labourCost: number; withoutRate: number; sales: number; labourPercent: number | null }

const hoursLabel = (hours: number) => {
  const minutes = Math.round(hours * 60);
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ""}`;
};

export default function AttendancePage() {
  return (
    <FeatureGate feature="attendance">
      <AttendanceBoard />
    </FeatureGate>
  );
}

function AttendanceBoard() {
  const range = useDateRange("week");
  const query = useBranchQuery<Attendance>("attendance", "/attendance", { params: { ...range.range }, refetchInterval: 60_000 });
  const [clocking, setClocking] = useState<Person | null>(null);
  const setRate = useBranchMutation<{ id: string; hourlyRate: number | null }>(({ id, hourlyRate }) => ({ method: "patch", path: `/attendance/staff/${id}/rate`, body: { hourlyRate } }), { invalidates: ["attendance"], success: "Rate saved" });
  return (
    <>
      <PageHeader title="Attendance" description="Keep this open on a tablet at the staff entrance. People tap their name and enter their PIN.">
        <RangePicker state={range} />
      </PageHeader>
      <Async query={query} rows={6}>
        {(data) => {
          const inNow = data.people.filter((p) => p.clockedInAt).length;
          return (
            <div className="space-y-5">
              <StatStrip className="lg:grid-cols-4">
                <Stat icon={UserCheck} label="Working now" value={inNow}>of {data.people.length} people</Stat>
                <Stat icon={Clock} label="Hours worked" value={hoursLabel(data.people.reduce((s, p) => s + p.hours, 0))} />
                <Stat icon={Wallet} label="Labour cost" value={money(data.labourCost)}>{data.withoutRate > 0 ? `${data.withoutRate} without an hourly rate` : "Everyone has a rate"}</Stat>
                <Stat icon={Percent} label="Share of sales" value={data.labourPercent == null ? "—" : `${count(data.labourPercent)}%`}>Many restaurants aim for 20 to 30%</Stat>
              </StatStrip>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
                {data.people.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      disabled={!p.hasPin}
                      onClick={() => setClocking(p)}
                      className={cn("flex h-full w-full flex-col rounded-2xl p-4 text-left ring-1 outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60", p.clockedInAt ? "bg-accent text-accent-foreground ring-primary/30" : "bg-card shadow-card ring-border hover:ring-primary/40")}
                    >
                      <span className="font-medium">{p.name}</span>
                      <span className="text-xs opacity-75">{humanize(p.role)}</span>
                      <span className="mt-4 text-sm font-medium">{p.clockedInAt ? `In since ${formatTime(p.clockedInAt)}` : p.hasPin ? "Tap to clock in" : "No PIN set"}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="grid items-start gap-5 xl:grid-cols-2">
                <Panel title="Hours and pay" flush>
                  <DataTable
                    rows={data.people}
                    rowKey={(p) => p.id}
                    initialSort={{ key: "hours", desc: true }}
                    columns={[
                      { key: "name", header: "Name", sort: (p) => p.name, cell: (p) => <span className="font-medium">{p.name}</span> },
                      { key: "hours", header: "Hours", align: "right", sort: (p) => p.hours, cell: (p) => hoursLabel(p.hours) },
                      { key: "rate", header: "Per hour", align: "right", cell: (p) => (
                        <Input
                          type="number"
                          min="0"
                          aria-label={`Hourly rate for ${p.name}`}
                          placeholder="₹"
                          defaultValue={p.hourlyRate ?? ""}
                          className="ml-auto h-8 w-20 text-right"
                          onBlur={(e) => {
                            const next = e.target.value === "" ? null : Number(e.target.value);
                            if (next !== (p.hourlyRate == null ? null : Number(p.hourlyRate))) setRate.mutate({ id: p.id, hourlyRate: next });
                          }}
                        />
                      ) },
                      { key: "cost", header: "Pay", align: "right", sort: (p) => p.cost ?? -1, cell: (p) => money(p.cost) },
                    ]}
                  />
                </Panel>
                <Panel title="Clock-ins" flush>
                  <DataTable
                    rows={data.entries}
                    rowKey={(e) => e.id}
                    empty="Nobody clocked in during this period."
                    columns={[
                      { key: "name", header: "Name", cell: (e) => <span className="font-medium">{e.name}</span> },
                      { key: "in", header: "In", cell: (e) => formatDateTime(e.clockIn) },
                      { key: "out", header: "Out", cell: (e) => (e.clockOut ? formatTime(e.clockOut) : <Pill tone="good">Working</Pill>) },
                      { key: "hours", header: "Hours", align: "right", from: "sm", cell: (e) => hoursLabel(e.hours) },
                    ]}
                  />
                </Panel>
              </div>
            </div>
          );
        }}
      </Async>
      {clocking && <PinPad person={clocking} onClose={() => setClocking(null)} />}
    </>
  );
}

function PinPad({ person, onClose }: { person: Person; onClose: () => void }) {
  const [pin, setPin] = useState("");
  const clock = useBranchMutation<void>(() => ({ method: "post", path: "/attendance/clock", body: { userId: person.id, pin } }), {
    invalidates: ["attendance"],
    success: person.clockedInAt ? `Bye, ${person.name}. You are clocked out.` : `Welcome, ${person.name}. You are clocked in.`,
  });
  const press = (digit: string) => setPin((was) => (was + digit).slice(0, 8));
  const key = "flex h-14 items-center justify-center rounded-xl bg-muted font-heading text-xl font-semibold outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring";
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent
        className="sm:max-w-xs"
        onKeyDown={(e) => {
          if (/^\d$/.test(e.key)) press(e.key);
          if (e.key === "Backspace") setPin((was) => was.slice(0, -1));
        }}
      >
        <DialogHeader>
          <DialogTitle>{person.name}</DialogTitle>
          <DialogDescription>Enter your PIN to clock {person.clockedInAt ? "out" : "in"}.</DialogDescription>
        </DialogHeader>
        <p className="flex h-10 items-center justify-center gap-3" aria-label={`${pin.length} digits entered`}>
          {Array.from({ length: Math.max(4, pin.length) }, (_, i) => <span key={i} className={cn("size-3 rounded-full", i < pin.length ? "bg-primary" : "bg-border")} />)}
        </p>
        <div className="grid grid-cols-3 gap-2">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => <button key={d} type="button" className={key} onClick={() => press(d)}>{d}</button>)}
          <span />
          <button type="button" className={key} onClick={() => press("0")}>0</button>
          <button type="button" className={key} aria-label="Delete" onClick={() => setPin(pin.slice(0, -1))}><Delete className="size-5" /></button>
        </div>
        <Button size="lg" disabled={pin.length < 4 || clock.isPending} onClick={() => clock.mutate(undefined, { onSuccess: onClose, onError: () => setPin("") })}>
          Clock {person.clockedInAt ? "out" : "in"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
