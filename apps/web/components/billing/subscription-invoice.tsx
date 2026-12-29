import { BRAND } from "@/lib/brand";
import { PrintSheet } from "@/components/kit/print-sheet";
import { formatCurrency } from "@/lib/format";

export interface PrintableInvoice {
  number: string;
  issued: string;
  status: string;
  billTo: string;
  billToDetail?: string | null;
  plan: string;
  period: string;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
}

/** Prints one subscription invoice on A4. */
export function SubscriptionInvoicePrint({ invoice, onDone }: { invoice: PrintableInvoice; onDone: () => void }) {
  return (
    <PrintSheet page="210mm 297mm" onDone={onDone}>
      <div className="print-page" style={{ width: "210mm", height: "297mm", padding: "22mm", background: "#fff", color: "#111", fontSize: "11pt", lineHeight: 1.5 }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <div><p style={{ fontFamily: "var(--font-display)", fontSize: "20pt", fontWeight: 700 }}>{BRAND}</p></div>
          <div style={{ textAlign: "right" }}><p style={{ fontSize: "16pt", fontWeight: 600 }}>Invoice</p><p>{invoice.number}</p><p>{invoice.issued}</p></div>
        </div>
        <div style={{ marginTop: "16mm" }}><p style={{ color: "#666" }}>Billed to</p><p style={{ fontWeight: 600 }}>{invoice.billTo}</p>{invoice.billToDetail && <p>{invoice.billToDetail}</p>}</div>
        <table style={{ width: "100%", marginTop: "14mm", borderCollapse: "collapse" }}>
          <thead><tr style={{ borderBottom: "1px solid #111", textAlign: "left" }}><th style={{ padding: "2mm 0" }}>Plan</th><th>Period</th><th style={{ textAlign: "right" }}>Amount</th></tr></thead>
          <tbody><tr style={{ borderBottom: "1px solid #ddd" }}><td style={{ padding: "3mm 0" }}>{invoice.plan}</td><td>{invoice.period}</td><td style={{ textAlign: "right" }}>{formatCurrency(invoice.subtotal)}</td></tr></tbody>
        </table>
        <table style={{ marginLeft: "auto", marginTop: "5mm", minWidth: "70mm" }}>
          <tbody>
            {invoice.discount > 0 && <tr><td>Discount</td><td style={{ textAlign: "right" }}>−{formatCurrency(invoice.discount)}</td></tr>}
            <tr><td>GST</td><td style={{ textAlign: "right" }}>{formatCurrency(invoice.tax)}</td></tr>
            <tr style={{ fontWeight: 700, fontSize: "13pt" }}><td>Total</td><td style={{ textAlign: "right" }}>{formatCurrency(invoice.total)}</td></tr>
          </tbody>
        </table>
        <p style={{ marginTop: "14mm" }}>{invoice.status}</p>
      </div>
    </PrintSheet>
  );
}
