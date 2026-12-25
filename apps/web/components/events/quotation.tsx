import type { EventLineDto, EventStatusDto } from "@nodedr-restaurant/types";
import type { Tone } from "@/components/kit/page";
import { formatCurrency } from "@/lib/format";

export interface EventRow {
  id: string;
  title: string;
  kind: string;
  hostName: string;
  hostPhone: string;
  hostEmail: string | null;
  eventDate: string;
  startTime: string | null;
  endTime: string | null;
  guests: number;
  venue: string | null;
  lines: EventLineDto[];
  discount: number;
  taxPercent: number;
  subtotal: number;
  total: number;
  terms: string | null;
  notes: string | null;
  status: EventStatusDto;
  publicToken: string;
  acceptedAt: string | null;
  paid: number;
}
export interface EventDetail extends EventRow {
  payments: { id: string; amount: number; method: string; note: string | null; createdAt: string; createdBy: { name: string } | null }[];
}

export const EVENT_STATUS: Record<EventStatusDto, { label: string; tone: Tone }> = {
  ENQUIRY: { label: "Enquiry", tone: "info" },
  QUOTED: { label: "Quote sent", tone: "warn" },
  CONFIRMED: { label: "Confirmed", tone: "good" },
  COMPLETED: { label: "Done", tone: "neutral" },
  LOST: { label: "Lost", tone: "neutral" },
};

export const eventDay = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "long", year: "numeric" });
export const eventTime = (e: { startTime: string | null; endTime: string | null }) => [e.startTime, e.endTime].filter(Boolean).join(" to ");

export type QuoteData = Pick<EventRow, "lines" | "guests" | "discount" | "taxPercent" | "subtotal" | "total" | "paid">;

/** The priced lines of a quote, the same on the host's phone and on paper. */
export function QuoteTable({ quote: q }: { quote: QuoteData }) {
  const taxable = q.subtotal - q.discount;
  const sums: [string, number][] = [
    ["Subtotal", q.subtotal],
    ...(q.discount > 0 ? [["Discount", -q.discount] as [string, number]] : []),
    ...(q.taxPercent > 0 ? [[`GST ${q.taxPercent}%`, q.total - taxable] as [string, number]] : []),
  ];
  return (
    <table className="w-full border-collapse text-[0.95em]">
      <thead>
        <tr className="border-b text-left text-[0.9em] opacity-70"><th className="py-2 font-medium">Item</th><th className="py-2 text-right font-medium">Rate</th><th className="py-2 text-right font-medium">Amount</th></tr>
      </thead>
      <tbody>
        {q.lines.map((line, i) => {
          const units = line.quantity * (line.perGuest ? q.guests : 1);
          return (
            <tr key={i} className="border-b align-top [break-inside:avoid]">
              <td className="py-2.5 pr-3">{line.name}{line.perGuest && <span className="block text-[0.85em] opacity-70">{q.guests} guests{line.quantity !== 1 && `, ${line.quantity} each`}</span>}</td>
              <td className="py-2.5 pr-3 text-right whitespace-nowrap tabular-nums">{formatCurrency(line.rate)}{units !== 1 && !line.perGuest && ` × ${units}`}</td>
              <td className="py-2.5 text-right tabular-nums">{formatCurrency(line.rate * units)}</td>
            </tr>
          );
        })}
      </tbody>
      <tfoot>
        {sums.map(([label, value]) => <tr key={label}><td colSpan={2} className="pt-2 text-right">{label}</td><td className="pt-2 text-right tabular-nums">{value < 0 && "−"}{formatCurrency(Math.abs(value))}</td></tr>)}
        <tr className="text-[1.2em] font-semibold"><td colSpan={2} className="pt-3 text-right">Total</td><td className="pt-3 text-right tabular-nums">{formatCurrency(q.total)}</td></tr>
        {q.paid > 0 && (
          <>
            <tr><td colSpan={2} className="pt-2 text-right">Advance received</td><td className="pt-2 text-right tabular-nums">−{formatCurrency(q.paid)}</td></tr>
            <tr className="font-semibold"><td colSpan={2} className="pt-2 text-right">Balance</td><td className="pt-2 text-right tabular-nums">{formatCurrency(q.total - q.paid)}</td></tr>
          </>
        )}
      </tfoot>
    </table>
  );
}
