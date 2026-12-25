"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { dayLabel } from "@/lib/format";
import { NativeSelect, Segmented } from "./form";

export interface DateRange {
  from: string;
  to: string;
}

const pad = (n: number) => String(n).padStart(2, "0");
const key = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return key(d);
};

const PRESETS = {
  today: { label: "Today", range: () => ({ from: daysAgo(0), to: daysAgo(0) }) },
  week: { label: "7 days", range: () => ({ from: daysAgo(6), to: daysAgo(0) }) },
  month: { label: "30 days", range: () => ({ from: daysAgo(29), to: daysAgo(0) }) },
  thisMonth: {
    label: "This month",
    range: () => {
      const d = new Date();
      return { from: key(new Date(d.getFullYear(), d.getMonth(), 1)), to: key(d) };
    },
  },
  lastMonth: {
    label: "Last month",
    range: () => {
      const d = new Date();
      return { from: key(new Date(d.getFullYear(), d.getMonth() - 1, 1)), to: key(new Date(d.getFullYear(), d.getMonth(), 0)) };
    },
  },
} satisfies Record<string, { label: string; range: () => DateRange }>;
type Preset = keyof typeof PRESETS;

const OPTIONS = [
  ...Object.entries(PRESETS).map(([value, p]) => ({ value: value as Preset, label: p.label })),
  { value: "custom" as const, label: "Custom" },
];

export function useDateRange(initial: Preset = "month") {
  const [preset, setPreset] = useState<Preset | "custom">(initial);
  const [range, setRange] = useState<DateRange>(() => PRESETS[initial].range());
  const choose = (next: Preset | "custom") => {
    setPreset(next);
    if (next !== "custom") setRange(PRESETS[next].range());
  };
  return { preset, range, choose, setRange };
}

export function RangePicker({ state }: { state: ReturnType<typeof useDateRange> }) {
  const { preset, range, choose, setRange } = state;
  return (
    <div className="flex max-w-full flex-wrap items-center gap-2">
      <NativeSelect aria-label="Period" value={preset} onChange={(e) => choose(e.target.value as Preset | "custom")} className="w-auto sm:hidden">
        {OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </NativeSelect>
      <Segmented label="Period" value={preset} onChange={choose} options={OPTIONS} className="hidden sm:inline-flex" />
      {preset === "custom" && (
        <div className="flex items-center gap-2">
          <Input type="date" aria-label="From" value={range.from} max={range.to} className="w-auto" onChange={(e) => e.target.value && setRange({ ...range, from: e.target.value })} />
          <Input type="date" aria-label="To" value={range.to} min={range.from} max={daysAgo(0)} className="w-auto" onChange={(e) => e.target.value && setRange({ ...range, to: e.target.value })} />
        </div>
      )}
    </div>
  );
}

export function rangeLabel({ from, to }: DateRange): string {
  return from === to ? dayLabel(from, true) : `${dayLabel(from)} to ${dayLabel(to)}`;
}
