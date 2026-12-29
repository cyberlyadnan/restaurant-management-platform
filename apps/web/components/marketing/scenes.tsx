"use client";

import { motion } from "motion/react";
import { DishImage } from "@/components/guest/dish-image";
import { DietaryBadge } from "@/components/pos/dietary-badge";
import { cn } from "@/lib/utils";
import { SampleBill } from "@/components/kit/sample-bill";

const card = "rounded-2xl bg-card text-card-foreground shadow-card ring-1 ring-border";

export function PhoneScene() {
  const dishes = [{ name: "Paneer Tikka", price: 280, veg: true, n: 2 }, { name: "Butter Chicken", price: 480, veg: false, n: 1 }, { name: "Butter Naan", price: 70, veg: true, n: 4 }];
  return (
    <div className="w-72 overflow-hidden rounded-[2rem] bg-card shadow-card ring-8 ring-sidebar">
      <div className="bg-sidebar px-5 pt-6 pb-4"><p className="font-heading text-lg font-semibold text-white">Saffron Table</p><p className="text-xs text-sidebar-primary">Table 4</p></div>
      <ul className="divide-y px-4">
        {dishes.map((d) => <li key={d.name} className="flex items-center gap-2.5 py-3 text-sm"><DishImage name={d.name} className="size-11 rounded-xl" /><DietaryBadge isVeg={d.veg} size="sm" /><span className="flex-1 font-medium">{d.name}<span className="block font-normal text-muted-foreground">₹{d.price}</span></span><span className="rounded-lg px-3 py-1 font-semibold ring-1 ring-border tabular-nums">{d.n}</span></li>)}
      </ul>
      <p className="mx-4 mb-2 rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">Naan crisp, please</p>
      <div className="p-4 pt-1"><p className="rounded-lg bg-primary py-2.5 text-center text-sm font-semibold text-primary-foreground">Send to kitchen</p></div>
    </div>
  );
}

export function KitchenScene() {
  const tickets = [
    { station: "Tandoor", wait: "4 min", tone: "bg-brand-600", lines: ["2 Paneer Tikka", "4 Butter Naan"], note: "Naan crisp" },
    { station: "Main kitchen", wait: "14 min", tone: "bg-marigold-500", lines: ["1 Butter Chicken"], note: null },
    { station: "Bar", wait: "1 min", tone: "bg-brand-600", lines: ["2 Fresh Lime Soda"], note: null },
  ];
  return (
    <div className="grid w-full gap-4 sm:grid-cols-3">
      {tickets.map((t) => (
        <div key={t.station} className={cn(card, "overflow-hidden rounded-xl")}>
          <div className={cn("h-1.5", t.tone)} />
          <div className="p-4"><p className="flex justify-between text-sm text-muted-foreground"><span>{t.station}</span><span className="tabular-nums">{t.wait}</span></p><p className="mt-1 font-heading text-2xl font-semibold">Table 4</p><ul className="mt-3 space-y-1.5 text-sm font-medium">{t.lines.map((l) => <li key={l}>{l}</li>)}</ul>{t.note && <p className="mt-2 text-sm text-warning">{t.note}</p>}</div>
        </div>
      ))}
    </div>
  );
}

export function BillScene() {
  return (
    <div className="flex w-full flex-wrap items-center justify-center gap-6">
      <SampleBill className="w-64 shrink-0 shadow-card" />
      <div className={cn(card, "w-full max-w-60 p-5 text-sm")}>
        <p className="font-medium">Paid three ways</p>
        <ul className="mt-3 space-y-2">{[["UPI", "693"], ["Card", "400"], ["Cash", "293"]].map(([k, v]) => <li key={k} className="flex justify-between"><span className="text-muted-foreground">{k}</span><span className="tabular-nums">₹{v}</span></li>)}</ul>
        <p className="mt-3 flex justify-between border-t pt-3 font-semibold"><span>Left to pay</span><span>₹0</span></p>
      </div>
    </div>
  );
}

export function StockScene() {
  const rows = [["Paneer", 6.4, 9, "kg", false], ["Butter", 1.2, 8, "kg", true], ["Fresh cream", 5.1, 8, "L", false], ["Chicken", 11.8, 20, "kg", false]] as const;
  return (
    <div className={cn(card, "w-full max-w-md p-6")}>
      <ul className="space-y-5">
        {rows.map(([name, left, full, unit, low]) => (
          <li key={name}>
            <p className="flex justify-between text-sm"><span className="font-medium">{name}</span><span className={cn("tabular-nums", low ? "font-medium text-destructive" : "text-muted-foreground")}>{low && "Order today, "}{left} {unit} left</span></p>
            <div className="mt-2 h-2 rounded-full bg-chart-track"><motion.div initial={{ width: "100%" }} whileInView={{ width: `${(left / full) * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} className={cn("h-full rounded-full", low ? "bg-destructive" : "bg-primary")} /></div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function CloseScene() {
  return (
    <div className="grid w-full max-w-2xl gap-4 sm:grid-cols-[1fr_1.2fr]">
      <div className="rounded-2xl bg-sidebar p-6 text-sidebar-foreground">
        <p className="text-sm">Left over today</p>
        <p className="mt-1 font-heading text-4xl font-semibold tracking-tight text-white">₹21,340</p>
        <dl className="mt-6 space-y-2 text-sm">{[["Sales", "₹1,02,480"], ["Ingredients", "₹34,850"], ["Staff and rent", "₹41,410"], ["GST", "₹4,880"]].map(([k, v]) => <div key={k} className="flex justify-between"><dt>{k}</dt><dd className="text-white tabular-nums">{v}</dd></div>)}</dl>
      </div>
      <div className={cn(card, "p-6")}>
        <p className="font-medium">Ask about tomorrow</p>
        <ul className="mt-4 space-y-4 text-sm">
          <li><p className="font-medium">3 dishes cancelled after cooking</p><p className="text-muted-foreground">₹1,240, all on one login</p></li>
          <li><p className="font-medium">Cash drawer ₹310 short</p><p className="text-muted-foreground">Evening shift</p></li>
          <li><p className="font-medium">Discounts twice the usual</p><p className="text-muted-foreground">9 bills, ₹2,115</p></li>
        </ul>
      </div>
    </div>
  );
}

export function MessageScene() {
  return (
    <div className={cn(card, "w-full max-w-md p-6")}>
      <p className="flex items-baseline justify-between"><span className="font-medium">Meera has not come for 41 days</span><span className="text-sm text-muted-foreground">Usually every 12</span></p>
      <p className="mt-4 rounded-2xl rounded-tl-sm bg-accent px-4 py-3 text-sm leading-relaxed">Hi Meera, your table by the window misses you. The Paneer Tikka is on us this week. Show COMEBACK when you pay. Saffron Table</p>
      <p className="mt-4 rounded-lg bg-primary py-2.5 text-center text-sm font-semibold text-primary-foreground">Open in WhatsApp</p>
    </div>
  );
}

export function OutletScene() {
  const outlets = [["Church Street", 84, "₹84,260", "27%"], ["Lakeside", 61, "₹61,480", "29%"], ["Airport Road", 38, "₹38,150", "36%"]] as const;
  return (
    <div className={cn(card, "w-full max-w-md p-6")}>
      <ul className="space-y-5">
        {outlets.map(([name, width, sales, food], index) => (
          <li key={name}>
            <p className="flex justify-between text-sm"><span className="font-medium">{name}</span><span className="tabular-nums">{sales}</span></p>
            <div className="mt-2 h-2 rounded-full bg-chart-track"><div className="h-full rounded-full bg-primary" style={{ width: `${width}%` }} /></div>
            <p className={cn("mt-1.5 text-xs", index === 2 ? "font-medium text-warning" : "text-muted-foreground")}>Food cost {food}{index === 2 && ", look here first"}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
