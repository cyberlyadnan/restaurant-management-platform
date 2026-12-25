"use client";

import Link from "next/link";
import { useState } from "react";
import { PALETTES } from "@/components/qr-studio/palettes";
import { CARD_DESIGNS, QrTableCard, type CardDesign } from "@/components/qr-studio/table-card";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const OTHERS: Record<CardDesign, CardDesign[]> = { arch: ["jaali", "ticket"], jaali: ["thali", "arch"], thali: ["ticket", "jaali"], ticket: ["arch", "thali"], plain: ["jaali", "arch"] };

/** The product's own card maker, live on the page. */
export function QrMaker() {
  const [name, setName] = useState("");
  const [design, setDesign] = useState<CardDesign>("arch");
  const [palette, setPalette] = useState(PALETTES[0]);
  const content = { restaurant: name.trim() || "Your restaurant", table: "Table 4", headline: "Scan to order", note: "Order, call a waiter or ask for the bill from your phone.", url: "https://example.com/order/table-4", logoUrl: null, shape: "round" as const };
  const [left, right] = OTHERS[design];
  const at = PALETTES.indexOf(palette);
  return (
    <section id="qr" className="scroll-mt-16 overflow-hidden bg-background">
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.15fr] lg:py-28">
        <div>
          <h2 className="font-heading text-4xl font-semibold tracking-[-0.025em] sm:text-5xl">Put your name on the table</h2>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-muted-foreground">Type it below. The same studio makes the cards for every table, plus pamphlets with your dishes, prices and offers, ready for any printer.</p>
          <div className="mt-8 max-w-sm space-y-6">
            <Input aria-label="Your restaurant's name" placeholder="Your restaurant's name" maxLength={24} value={name} onChange={(e) => setName(e.target.value)} className="h-12 bg-card text-base" />
            <div role="radiogroup" aria-label="Card design" className="flex flex-wrap gap-2">
              {CARD_DESIGNS.map((d) => <button key={d.key} type="button" role="radio" aria-checked={design === d.key} onClick={() => setDesign(d.key)} className={cn("rounded-lg px-3.5 py-2 text-sm font-medium ring-1 outline-none focus-visible:ring-2 focus-visible:ring-ring", design === d.key ? "bg-foreground text-background ring-foreground" : "bg-card ring-border hover:ring-foreground/40")}>{d.name}</button>)}
            </div>
            <div role="radiogroup" aria-label="Colours" className="flex flex-wrap gap-3">
              {PALETTES.map((p) => <button key={p.key} type="button" role="radio" aria-checked={palette === p} aria-label={p.name} onClick={() => setPalette(p)} className={cn("size-10 rounded-full ring-2 ring-offset-2 ring-offset-background outline-none focus-visible:ring-ring", palette === p ? "ring-primary" : "ring-transparent")} style={{ background: `linear-gradient(135deg, ${p.base} 50%, ${p.accent} 50%)` }} />)}
            </div>
            <Link href="/register?plan=professional" className={buttonVariants({ size: "lg" })}>Make cards for my tables</Link>
          </div>
        </div>
        <div className="relative flex h-[26rem] items-center justify-center text-[5.2px] sm:h-[34rem] sm:text-[8px]" aria-hidden>
          <div className="absolute translate-x-[-62%] -rotate-6 scale-[0.8] shadow-card"><QrTableCard design={left} format="tent" palette={PALETTES[(at + 1) % PALETTES.length]} content={content} /></div>
          <div className="absolute translate-x-[62%] rotate-6 scale-[0.8] shadow-card"><QrTableCard design={right} format="tent" palette={PALETTES[(at + 2) % PALETTES.length]} content={content} /></div>
          <div className="relative shadow-2xl"><QrTableCard design={design} format="tent" palette={palette} content={content} /></div>
        </div>
      </div>
    </section>
  );
}
