"use client";

import { useId, useState } from "react";
import { money } from "@/lib/format";

const CHECKS = [
  ["Discounts", "given more often, or bigger, than your team usually gives"],
  ["Cancelled dishes", "taken off the bill after the kitchen cooked them"],
  ["Refunds", "that cluster on one login or one hour"],
  ["Cash", "that does not match when a shift closes"],
];

export function LeakCalculator() {
  const [sales, setSales] = useState(8);
  const [share, setShare] = useState(2);
  const month = (sales * 100_000 * share) / 100;
  return (
    <section className="bg-[linear-gradient(180deg,var(--sidebar)_0%,var(--sidebar-deep)_100%)] text-sidebar-foreground">
      <div className="mx-auto grid max-w-6xl gap-14 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:gap-20 lg:py-28">
        <div>
          <h2 className="font-heading text-4xl font-semibold tracking-[-0.025em] text-white sm:text-5xl">Small leaks add up to a big number</h2>
          <p className="mt-5 max-w-lg text-lg leading-relaxed">Leak Guard compares every login, shift and day with your own normal, and shows only what stands out.</p>
          <dl className="mt-8 divide-y divide-sidebar-border border-y border-sidebar-border">
            {CHECKS.map(([name, text]) => <div key={name} className="grid gap-x-6 py-4 sm:grid-cols-[9rem_1fr]"><dt className="font-medium text-white">{name}</dt><dd>{text}</dd></div>)}
          </dl>
        </div>
        <div className="self-center rounded-3xl bg-sidebar-accent p-7 ring-1 ring-white/10 sm:p-10">
          <Slider label="Your sales in a month" display={sales >= 100 ? "₹1 crore" : `₹${sales} lakh`} min={1} max={100} value={sales} onChange={setSales} />
          <Slider label="Slipping away" display={`${share}%`} min={0.5} max={6} step={0.5} value={share} onChange={setShare} />
          <p className="mt-9 text-sm">That is, every year</p>
          <p className="font-heading text-[clamp(2.75rem,6vw,4.25rem)] leading-tight font-semibold tracking-[-0.03em] text-sidebar-primary tabular-nums">{money(month * 12)}</p>
          <p className="mt-1 text-sm">or {money(month)} a month. This is only your numbers multiplied; your own share may be lower or higher.</p>
        </div>
      </div>
    </section>
  );
}

function Slider({ label, display, value, onChange, ...range }: { label: string; display: string; value: number; onChange: (value: number) => void; min: number; max: number; step?: number }) {
  const id = useId();
  return (
    <div className="mb-7">
      <div className="flex items-baseline justify-between"><label htmlFor={id}>{label}</label><output htmlFor={id} className="font-heading text-xl font-semibold text-white tabular-nums">{display}</output></div>
      <input id={id} type="range" {...range} value={value} aria-valuetext={display} onChange={(e) => onChange(Number(e.target.value))} className="mt-2 w-full accent-sidebar-primary" />
    </div>
  );
}
