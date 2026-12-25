"use client";

import { Printer } from "lucide-react";
import { useState } from "react";
import { shortDate, StatusPill } from "@/components/admin/shared";
import { SubscriptionInvoicePrint } from "@/components/billing/subscription-invoice";
import { Async, PageHeader, Panel } from "@/components/kit/page";
import { DataTable } from "@/components/kit/table";
import { Button } from "@/components/ui/button";
import { usePlatformQuery, type AdminInvoice } from "@/hooks/use-platform";
import { formatCurrency } from "@/lib/format";

export default function InvoicesPage() {
  const query = usePlatformQuery<AdminInvoice[]>("invoices");
  const [printing, setPrinting] = useState<AdminInvoice | null>(null);
  return (
    <>
      <PageHeader title="Invoices" description="Made on every new plan, renewal and upgrade." />
      <Panel flush>
        <Async query={query}>
          {(rows) => (
            <DataTable<AdminInvoice>
              rows={rows}
              rowKey={(i) => i.id}
              empty="No invoices yet."
              columns={[
                { key: "number", header: "Invoice", cell: (i) => <span className="font-medium">{i.invoiceNumber}</span> },
                { key: "who", header: "Restaurant", sort: (i) => i.restaurant?.name ?? "", cell: (i) => i.restaurant?.name },
                { key: "plan", header: "Plan", from: "md", cell: (i) => i.subscription?.plan.name ?? "—" },
                { key: "issued", header: "Issued", from: "sm", sort: (i) => i.issueDate, cell: (i) => shortDate(i.issueDate) },
                { key: "status", header: "Status", cell: (i) => <StatusPill status={i.status} /> },
                { key: "total", header: "Total", align: "right", sort: (i) => Number(i.totalAmount), cell: (i) => formatCurrency(i.totalAmount) },
                { key: "print", header: "", align: "right", cell: (i) => <Button variant="ghost" size="icon" aria-label={`Print ${i.invoiceNumber}`} onClick={() => setPrinting(i)}><Printer /></Button> },
              ]}
            />
          )}
        </Async>
      </Panel>
      {printing && (
        <SubscriptionInvoicePrint
          onDone={() => setPrinting(null)}
          invoice={{
            number: printing.invoiceNumber,
            issued: shortDate(printing.issueDate),
            status: printing.paidAt ? `Paid on ${shortDate(printing.paidAt)}` : printing.dueDate ? `Due by ${shortDate(printing.dueDate)}` : "Payment due",
            billTo: printing.restaurant?.legalName ?? printing.restaurant?.name ?? "",
            billToDetail: printing.restaurant?.ownerEmail,
            plan: printing.subscription?.plan.name ?? "Plan",
            period: `${shortDate(printing.billingPeriodStart)} to ${shortDate(printing.billingPeriodEnd)}`,
            subtotal: Number(printing.subtotal),
            discount: Number(printing.discountAmount),
            tax: Number(printing.taxAmount),
            total: Number(printing.totalAmount),
          }}
        />
      )}
    </>
  );
}
