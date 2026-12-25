"use client";

import { Printer, Send } from "lucide-react";
import { useState } from "react";
import { Async, Pill } from "@/components/kit/page";
import { PrintSheet } from "@/components/kit/print-sheet";
import { RangePicker, rangeLabel, useDateRange } from "@/components/kit/range";
import { RECEIVED } from "@/components/kit/receive-money";
import { DataTable } from "@/components/kit/table";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useBranchQuery } from "@/hooks/use-branch-api";
import { dayLabel, formatCurrency, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { whatsappLink } from "@/lib/whatsapp";
import type { HouseAccount } from "./types";

interface Statement {
  account: { name: string; gstin: string | null; address: string | null };
  outlet: { name: string; address: string | null; gstNumber: string | null; upiVpa: string | null; restaurant: { name: string } };
  from: string;
  to: string;
  opening: number;
  closing: number;
  entries: { id: string; type: "CHARGE" | "PAYMENT" | "REFUND"; amount: number; method: string | null; note: string | null; order: { id: string; orderNumber: string } | null; createdAt: string; balance: number }[];
}

function describe(e: Statement["entries"][number]): string {
  if (e.type === "CHARGE") return `Bill ${e.order?.orderNumber ?? ""}`;
  if (e.type === "REFUND") return `Refund on ${e.order?.orderNumber ?? "a bill"}`;
  return [`Payment, ${RECEIVED.find((r) => r.value === e.method)?.label ?? "other"}`, e.note].filter(Boolean).join(", ");
}

export function StatementSheet({ account, onClose, onReceive }: { account: HouseAccount; onClose: () => void; onReceive: () => void }) {
  const range = useDateRange("thisMonth");
  const [printing, setPrinting] = useState(false);
  const query = useBranchQuery<Statement>("house-accounts", `/house-accounts/${account.id}/statement`, { params: { ...range.range } });
  return (
    <Sheet open onOpenChange={onClose}>
      <SheetContent className="w-full gap-0 data-[side=right]:sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle className="font-heading text-xl">{account.name}</SheetTitle>
          <SheetDescription>{[account.contactName, account.phone, account.gstin].filter(Boolean).join(", ") || "House account"}</SheetDescription>
        </SheetHeader>
        <div className="px-4 pb-4"><RangePicker state={range} /></div>
        <div className="scroll-slim min-h-0 flex-1 overflow-y-auto border-t">
          <Async query={query}>
            {(s) => (
              <>
                <dl className="grid grid-cols-2 border-b">
                  <div className="border-r px-5 py-4"><dt className="text-sm text-muted-foreground">Brought forward</dt><dd className="font-heading text-xl font-semibold">{formatCurrency(s.opening)}</dd></div>
                  <div className="px-5 py-4"><dt className="text-sm text-muted-foreground">Owed on {dayLabel(s.to)}</dt><dd className="font-heading text-xl font-semibold">{formatCurrency(s.closing)}</dd></div>
                </dl>
                <DataTable
                  rows={s.entries}
                  rowKey={(e) => e.id}
                  empty="Nothing in this period."
                  columns={[
                    { key: "date", header: "Date", from: "sm", cell: (e) => <span className="text-muted-foreground">{formatDateTime(e.createdAt)}</span> },
                    { key: "what", header: "Entry", className: "whitespace-normal", cell: (e) => <>{describe(e)}<span className="block text-xs text-muted-foreground sm:hidden">{formatDateTime(e.createdAt)}</span></> },
                    { key: "amount", header: "Amount", align: "right", cell: (e) => <span className={cn(e.type !== "CHARGE" && "text-success")}>{e.type !== "CHARGE" && "−"}{formatCurrency(e.amount)}</span> },
                    { key: "balance", header: "Balance", align: "right", from: "sm", cell: (e) => formatCurrency(e.balance) },
                  ]}
                />
                {printing && <StatementPrint statement={s} onDone={() => setPrinting(false)} />}
              </>
            )}
          </Async>
        </div>
        <div className="flex flex-wrap gap-2 border-t p-4">
          <Button className="flex-1" onClick={onReceive}>Receive payment</Button>
          <Button variant="outline" disabled={!query.data} onClick={() => setPrinting(true)}><Printer /> Print</Button>
          {account.phone && query.data && account.balance > 0 && (
            <a
              className={buttonVariants({ variant: "outline" })}
              target="_blank"
              rel="noreferrer"
              href={whatsappLink(account.phone, `Hello ${account.contactName ?? account.name}, your account at ${query.data.outlet.restaurant.name} stands at ${formatCurrency(account.balance)}.${query.data.outlet.upiVpa ? ` You can pay by UPI to ${query.data.outlet.upiVpa}.` : ""} Thank you.`)}
            >
              <Send /> Remind
            </a>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function StatementPrint({ statement: s, onDone }: { statement: Statement; onDone: () => void }) {
  const cell = { padding: "2mm 0", borderBottom: "1px solid #ddd" } as const;
  const right = { ...cell, textAlign: "right" } as const;
  return (
    <PrintSheet page="210mm 297mm" onDone={onDone}>
      <div style={{ width: "210mm", padding: "18mm", background: "#fff", color: "#111", fontSize: "10pt", lineHeight: 1.45 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: "10mm" }}>
          <div>
            <p style={{ fontFamily: "var(--font-display)", fontSize: "18pt", fontWeight: 700 }}>{s.outlet.restaurant.name}</p>
            <p>{s.outlet.name}{s.outlet.address && `, ${s.outlet.address}`}</p>
            {s.outlet.gstNumber && <p>GSTIN {s.outlet.gstNumber}</p>}
          </div>
          <div style={{ textAlign: "right" }}><p style={{ fontSize: "14pt", fontWeight: 600 }}>Account statement</p><p>{rangeLabel(s)}</p></div>
        </div>
        <div style={{ margin: "10mm 0 8mm" }}>
          <p style={{ fontWeight: 600 }}>{s.account.name}</p>
          {s.account.address && <p>{s.account.address}</p>}
          {s.account.gstin && <p>GSTIN {s.account.gstin}</p>}
        </div>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr style={{ textAlign: "left" }}><th style={cell}>Date</th><th style={cell}>Entry</th><th style={right}>Amount</th><th style={right}>Balance</th></tr></thead>
          <tbody>
            <tr><td style={cell}>{dayLabel(s.from)}</td><td style={cell}>Brought forward</td><td style={right} /><td style={right}>{formatCurrency(s.opening)}</td></tr>
            {s.entries.map((e) => (
              <tr key={e.id} style={{ breakInside: "avoid" }}><td style={cell}>{formatDateTime(e.createdAt)}</td><td style={cell}>{describe(e)}</td><td style={right}>{e.type !== "CHARGE" && "−"}{formatCurrency(e.amount)}</td><td style={right}>{formatCurrency(e.balance)}</td></tr>
            ))}
          </tbody>
        </table>
        <p style={{ marginTop: "8mm", textAlign: "right", fontSize: "13pt", fontWeight: 700 }}>To pay {formatCurrency(s.closing)}</p>
        {s.outlet.upiVpa && <p style={{ textAlign: "right" }}>UPI {s.outlet.upiVpa}</p>}
      </div>
    </PrintSheet>
  );
}

export function Overdue({ account }: { account: HouseAccount }) {
  if (account.balance <= 0) return <Pill tone="good">Settled</Pill>;
  if (account.ageing.older > 0) return <Pill tone="bad">Over 60 days</Pill>;
  if (account.ageing.days60 > 0) return <Pill tone="warn">Over 30 days</Pill>;
  return <Pill>Recent</Pill>;
}
