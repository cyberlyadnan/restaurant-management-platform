import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Panel } from "@/components/kit/page";
import type { DashboardOverview } from "@/hooks/use-dashboard";

const TABLES = [
  { key: "OCCUPIED", label: "Seated", color: "var(--chart-1)" },
  { key: "RESERVED", label: "Reserved", color: "var(--chart-3)" },
  { key: "CLEANING", label: "Cleaning", color: "var(--chart-2)" },
  { key: "AVAILABLE", label: "Free", color: "var(--chart-track)" },
  { key: "OUT_OF_SERVICE", label: "Out of service", color: "var(--chart-muted)" },
];

/** One dot per table, so a glance at the block says how full the room is. */
export function FloorCard({ tables }: { tables: DashboardOverview["tables"] }) {
  const total = Object.values(tables).reduce((a, b) => a + b, 0);
  const seated = tables.OCCUPIED ?? 0;
  return (
    <Panel title="Floor" action={<More href="/tables">Open tables</More>}>
      <p className="text-sm text-muted-foreground">
        <span className="font-heading text-2xl font-semibold text-foreground">{seated}</span> of {total} tables seated
      </p>
      <div className="mt-4 flex flex-wrap gap-1.5" aria-hidden>
        {TABLES.flatMap(({ key, color }) =>
          Array.from({ length: tables[key] ?? 0 }, (_, i) => (
            <span key={`${key}-${i}`} className="size-5 rounded-[5px]" style={{ background: color }} />
          )),
        )}
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
        {TABLES.filter(({ key }) => tables[key]).map(({ key, label, color }) => (
          <li key={key} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-[3px]" style={{ background: color }} />
            {label} <span className="font-medium tabular-nums">{tables[key]}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

const STAGES = [
  { keys: ["NEW", "ACCEPTED"], label: "Waiting" },
  { keys: ["PREPARING"], label: "Cooking" },
  { keys: ["READY"], label: "Ready to serve" },
];

export function KitchenCard({ kitchen, prep }: { kitchen: DashboardOverview["kitchen"]; prep: DashboardOverview["prep"] }) {
  return (
    <Panel title="Kitchen" action={<More href="/kds">Open kitchen screen</More>}>
      <ol className="grid grid-cols-3 gap-1">
        {STAGES.map(({ keys, label }) => {
          const tickets = keys.reduce((sum, k) => sum + (kitchen[k] ?? 0), 0);
          return (
            <li key={label} className="rounded-lg bg-muted px-3 py-3">
              <p className="font-heading text-2xl font-semibold">{tickets}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </li>
          );
        })}
      </ol>
      <p className="mt-4 text-sm text-muted-foreground">
        {prep.minutes === null
          ? "Average cooking time appears after the first ticket is marked ready."
          : `${prep.minutes.toFixed(0)} min on average from order to ready, over ${prep.tickets} tickets today.`}
      </p>
    </Panel>
  );
}

export function More({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
      {children} <ArrowRight className="size-3.5" />
    </Link>
  );
}
