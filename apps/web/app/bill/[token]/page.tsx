"use client";

import { useQuery } from "@tanstack/react-query";
import { Printer, ReceiptText } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { use } from "react";
import { EmptyState } from "@/components/kit/page";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BillFeedback } from "@/editions/slots/premium";
import { api } from "@/lib/api";
import { formatCurrency, formatDateTime, humanize } from "@/lib/format";

interface PublicBill {
  restaurantName: string;
  branch: { name: string; address: string | null; phone: string | null; gstNumber: string | null };
  footer: string | null;
  orderNumber: string;
  status: string;
  type: string;
  table: string | null;
  date: string;
  items: { name: string; quantity: number; lineTotal: number; modifiers: string[] }[];
  subtotal: number;
  discount: number;
  tax: number;
  tip: number;
  total: number;
  payments: { method: string; amount: number }[];
  due: number;
  upiLink: string | null;
  feedbackEnabled: boolean;
  feedbackGiven: boolean;
  googleReviewUrl: string | null;
}

export default function BillPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const { data: bill, error } = useQuery({ queryKey: ["bill", token], queryFn: () => api.get<PublicBill>(`/public/bills/${token}`), retry: false });

  if (error) return <main className="flex min-h-dvh items-center justify-center bg-background"><EmptyState icon={ReceiptText} title="We could not find this bill">Check the link, or ask the restaurant to send it again.</EmptyState></main>;
  return (
    <main className="min-h-dvh bg-background px-4 py-8 sm:py-14 print:p-0">
      <div className="mx-auto max-w-md space-y-5">
        {!bill ? <Skeleton className="h-[32rem] rounded-2xl" /> : (
          <>
            <article className="overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-border print:shadow-none print:ring-0">
              <header className="bg-sidebar px-6 py-7 text-sidebar-foreground print:bg-transparent print:text-black">
                <h1 className="font-heading text-2xl font-semibold tracking-tight text-white print:text-black">{bill.restaurantName}</h1>
                <p className="mt-1 text-sm">{[bill.branch.address ?? bill.branch.name, bill.branch.phone].filter(Boolean).join(", ")}</p>
                {bill.branch.gstNumber && <p className="mt-0.5 text-sm">GSTIN {bill.branch.gstNumber}</p>}
              </header>
              <div className="p-6">
                <div className="flex items-start justify-between gap-4 text-sm text-muted-foreground">
                  <p>Bill #{bill.orderNumber}<br />{formatDateTime(bill.date)}</p>
                  <p className="text-right">{humanize(bill.type)}{bill.table && <><br />Table {bill.table.replace(/^table\s*/i, "")}</>}</p>
                </div>
                <ul className="mt-5 space-y-2.5 border-t border-dashed pt-5 text-sm">
                  {bill.items.map((item, index) => (
                    <li key={index} className="flex gap-3">
                      <span className="w-6 text-muted-foreground tabular-nums">{item.quantity}×</span>
                      <span className="flex-1">{item.name}{item.modifiers.length > 0 && <span className="block text-xs text-muted-foreground">{item.modifiers.join(", ")}</span>}</span>
                      <span className="tabular-nums">{formatCurrency(item.lineTotal)}</span>
                    </li>
                  ))}
                </ul>
                <dl className="mt-5 space-y-1.5 border-t border-dashed pt-5 text-sm">
                  <Row label="Subtotal" value={bill.subtotal} />
                  {bill.discount > 0 && <Row label="Discount" value={-bill.discount} />}
                  {bill.tip > 0 && <Row label="Tip" value={bill.tip} />}
                  <Row label="GST included" value={bill.tax} />
                  <div className="flex items-baseline justify-between pt-2 font-heading text-2xl font-semibold"><dt className="text-lg">Total</dt><dd>{formatCurrency(bill.total)}</dd></div>
                </dl>
                {bill.payments.length > 0 && <p className="mt-2 text-sm text-muted-foreground">Paid by {[...new Set(bill.payments.map((p) => humanize(p.method)))].join(" and ")}</p>}
                {bill.footer && <p className="mt-5 border-t border-dashed pt-5 text-center text-sm text-muted-foreground">{bill.footer}</p>}
              </div>
            </article>
            {bill.due > 0 && (
              <section className="rounded-2xl bg-card p-6 text-center shadow-card ring-1 ring-border print:hidden">
                <p className="font-heading text-lg font-semibold">{formatCurrency(bill.due)} to pay</p>
                {bill.upiLink ? (
                  <>
                    <a href={bill.upiLink} className={buttonVariants({ size: "lg", className: "mt-4 w-full sm:hidden" })}>Pay with a UPI app</a>
                    <div className="mx-auto mt-4 w-fit rounded-xl bg-white p-3 ring-1 ring-border"><QRCodeSVG value={bill.upiLink} size={168} /></div>
                    <p className="mt-3 text-sm text-muted-foreground">Or scan with any UPI app, then show the team your payment.</p>
                  </>
                ) : <p className="mt-1 text-sm text-muted-foreground">Please pay at the counter.</p>}
              </section>
            )}
            {bill.feedbackEnabled && <BillFeedback token={token} given={bill.feedbackGiven} googleReviewUrl={bill.googleReviewUrl} />}
            <Button variant="ghost" className="w-full print:hidden" onClick={() => window.print()}><Printer /> Print or save as PDF</Button>
          </>
        )}
      </div>
    </main>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return <div className="flex justify-between"><dt className="text-muted-foreground">{label}</dt><dd className="tabular-nums">{value < 0 ? `−${formatCurrency(-value)}` : formatCurrency(value)}</dd></div>;
}
