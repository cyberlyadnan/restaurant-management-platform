"use client";

import { Gem, Sparkles, TrendingDown, TrendingUp } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Async, Panel, Pill, type Tone } from "@/components/kit/page";
import type { DateRange } from "@/components/kit/range";
import { DataTable } from "@/components/kit/table";
import { useBranchQuery } from "@/hooks/use-branch-api";
import { count, money } from "@/lib/format";
import { cn } from "@/lib/utils";

type Class = "STAR" | "WORKHORSE" | "PUZZLE" | "LOW" | "NO_COST";
interface Dish {
  id: string;
  name: string;
  category: string;
  quantity: number;
  revenue: number;
  margin: number | null;
  profit: number | null;
  class: Class;
}

const GROUPS: { key: Exclude<Class, "NO_COST">; label: string; meaning: string; action: string; icon: typeof Gem; tone: Tone }[] = [
  { key: "STAR", label: "Stars", meaning: "Sell well, earn well", action: "Keep the recipe fixed and place them first on the menu.", icon: Sparkles, tone: "good" },
  { key: "PUZZLE", label: "Hidden gems", meaning: "Earn well, sell little", action: "Ask staff to recommend them, or give them a better photo and name.", icon: Gem, tone: "info" },
  { key: "WORKHORSE", label: "Workhorses", meaning: "Sell well, earn little", action: "Raise the price a little or trim the portion cost.", icon: TrendingUp, tone: "warn" },
  { key: "LOW", label: "Weak dishes", meaning: "Sell little, earn little", action: "Drop them, or rework the recipe.", icon: TrendingDown, tone: "neutral" },
];

export function MenuProfit({ range }: { range: DateRange }) {
  const query = useBranchQuery<{ marginLine: number; popularityLine: number; items: Dish[]; neverSold: { id: string; name: string }[] }>("insights", "/insights/menu", { params: { ...range } });
  const [group, setGroup] = useState<Class | null>(null);
  return (
    <Async query={query} rows={8}>
      {(data) => {
        const shown = group ? data.items.filter((i) => i.class === group) : data.items;
        const uncosted = data.items.filter((i) => i.class === "NO_COST").length;
        return (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {GROUPS.map(({ key, label, meaning, action, icon: Icon }) => {
                const dishes = data.items.filter((i) => i.class === key);
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={group === key}
                    onClick={() => setGroup(group === key ? null : key)}
                    className={cn("flex flex-col rounded-2xl bg-card p-5 text-left shadow-card ring-1 outline-none focus-visible:ring-2 focus-visible:ring-ring", group === key ? "ring-2 ring-primary" : "ring-border hover:ring-primary/40")}
                  >
                    <span className="flex items-center justify-between">
                      <span className="flex items-center gap-2 font-heading font-semibold"><Icon className="size-4 text-muted-foreground" /> {label}</span>
                      <span className="font-heading text-2xl font-semibold tabular-nums">{dishes.length}</span>
                    </span>
                    <span className="mt-1 block text-sm text-muted-foreground">{meaning}</span>
                    <span className="mt-3 block text-sm">{action}</span>
                  </button>
                );
              })}
            </div>
            <Panel
              title={group ? GROUPS.find((g) => g.key === group)?.label : "Every dish sold"}
              description={`An average plate earns ${money(data.marginLine)} after ingredients. A dish counts as popular from ${count(data.popularityLine)} plates.`}
              flush
            >
              <DataTable
                rows={shown}
                rowKey={(i) => i.id}
                initialSort={{ key: "profit", desc: true }}
                empty="No dishes in this group."
                columns={[
                  { key: "name", header: "Dish", sort: (i) => i.name, cell: (i) => <span className="font-medium">{i.name}</span> },
                  {
                    key: "class",
                    header: "Group",
                    from: "sm",
                    cell: (i) => {
                      const g = GROUPS.find((x) => x.key === i.class);
                      return g ? <Pill tone={g.tone}>{g.label}</Pill> : <Pill>No cost set</Pill>;
                    },
                  },
                  { key: "quantity", header: "Sold", align: "right", sort: (i) => i.quantity, cell: (i) => count(i.quantity) },
                  { key: "margin", header: "Earns per plate", align: "right", from: "md", sort: (i) => i.margin ?? -1e9, cell: (i) => money(i.margin) },
                  { key: "profit", header: "Earned", align: "right", sort: (i) => i.profit ?? -1e9, cell: (i) => money(i.profit) },
                ]}
              />
              {uncosted > 0 && (
                <p className="border-t px-5 py-3 text-sm text-muted-foreground">
                  {uncosted} {uncosted === 1 ? "dish has" : "dishes have"} no ingredient cost yet. <Link href="/menu" className="font-medium text-primary hover:underline">Add costs in the menu</Link> to grade them.
                </p>
              )}
            </Panel>
            {data.neverSold.length > 0 && (
              <Panel title="Nobody ordered these" description="On the menu all period without a single sale.">
                <p className="text-sm">{data.neverSold.map((d) => d.name).join(", ")}</p>
              </Panel>
            )}
          </div>
        );
      }}
    </Async>
  );
}
