"use client";

import { MoreHorizontal } from "lucide-react";
import { CreateInvoiceDialog } from "@/components/inventory/create-invoice-dialog";
import { CreatePurchaseRequestDialog } from "@/components/inventory/create-purchase-request-dialog";
import { CreateQuotationDialog } from "@/components/inventory/create-quotation-dialog";
import { RecordPaymentDialog } from "@/components/inventory/record-payment-dialog";
import { FeatureGate } from "@/components/kit/feature-gate";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { DataTable } from "@/components/kit/table";
import { useBranch } from "@/hooks/use-branch";
import {
  usePurchaseRequests,
  useQuotations,
  useSupplierInvoices,
  useUpdatePurchaseRequestStatus,
  useUpdateQuotationStatus,
  type PurchaseRequest,
  type SupplierInvoice,
  type SupplierQuotation,
} from "@/hooks/use-procurement";
import { formatCurrency, humanize } from "@/lib/format";

const REQUEST_NEXT: Record<PurchaseRequest["status"], PurchaseRequest["status"][]> = {
  DRAFT: ["PENDING_APPROVAL"],
  PENDING_APPROVAL: ["APPROVED", "REJECTED"],
  APPROVED: [],
  REJECTED: [],
  CONVERTED: [],
};

const QUOTATION_NEXT: Record<SupplierQuotation["status"], SupplierQuotation["status"][]> = {
  DRAFT: ["RECEIVED"],
  RECEIVED: ["ACCEPTED", "REJECTED"],
  ACCEPTED: [],
  REJECTED: [],
};

const INVOICE_BADGE: Record<SupplierInvoice["status"], "default" | "secondary" | "outline" | "destructive"> = {
  UNPAID: "outline",
  PARTIALLY_PAID: "secondary",
  PAID: "default",
  CANCELLED: "destructive",
};

function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex flex-col items-center gap-2 py-12 text-center">
      <p className="text-sm font-medium text-foreground">{title}</p>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  );
}

function PurchaseRequestsSection({ branchId }: { branchId: string | null }) {
  const { data: requests, isLoading } = usePurchaseRequests(branchId);
  const updateStatus = useUpdatePurchaseRequestStatus(branchId);

  return (
    <Card className="overflow-hidden p-0">
      <div className="flex items-center justify-between border-b border-border p-4">
        <div>
          <h2 className="font-heading text-[1.05rem] font-semibold">Purchase requests</h2>
          <p className="text-sm text-muted-foreground">Raised by staff, waiting for your approval</p>
        </div>
        <CreatePurchaseRequestDialog branchId={branchId} />
      </div>
      {isLoading ? (
        <div className="flex flex-col gap-2 p-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-10 rounded-lg" />
          ))}
        </div>
      ) : requests && requests.length > 0 ? (
        <DataTable
          rows={requests}
          rowKey={(r) => r.id}
          columns={[
            { key: "request", header: "Request #", cell: (r) => <span className="font-medium">{r.requestNumber}</span> },
            {
              key: "requested-by",
              header: "Requested by",
              cell: (r) => <span className="text-muted-foreground">{r.requestedBy.name}</span>,
            },
            { key: "status", header: "Status", cell: (r) => <Badge variant="secondary">{humanize(r.status)}</Badge> },
            { key: "items", header: "Items", align: "right", cell: (r) => r.items.length },
            {
              key: "actions",
              header: "",
              cell: (r) => (
                <>
                  {REQUEST_NEXT[r.status].length > 0 && (
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        }
                      />
                      <DropdownMenuContent align="end">
                        {REQUEST_NEXT[r.status].map((status) => (
                          <DropdownMenuItem key={status} onClick={() => updateStatus.mutate({ id: r.id, status })}>
                            Move to {status.replace("_", " ").toLowerCase()}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </>
              ),
            },
          ]}
        />
      ) : (
        <EmptyState title="No purchase requests yet" description="Staff can raise a request here before a purchase order is cut." />
      )}
    </Card>
  );
}

function QuotationsSection({ branchId }: { branchId: string | null }) {
  const { data: quotations, isLoading } = useQuotations(branchId);
  const updateStatus = useUpdateQuotationStatus(branchId);

  return (
    <Card className="overflow-hidden p-0">
      <div className="flex items-center justify-between border-b border-border p-4">
        <div>
          <h2 className="font-heading text-[1.05rem] font-semibold">Supplier quotations</h2>
          <p className="text-xs text-muted-foreground">Compare prices across suppliers before ordering</p>
        </div>
        <CreateQuotationDialog branchId={branchId} />
      </div>
      {isLoading ? (
        <div className="flex flex-col gap-2 p-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-10 rounded-lg" />
          ))}
        </div>
      ) : quotations && quotations.length > 0 ? (
        <DataTable
          rows={quotations}
          rowKey={(q) => q.id}
          columns={[
            { key: "quote", header: "Quote #", cell: (q) => <span className="font-medium">{q.quotationNumber}</span> },
            { key: "supplier", header: "Supplier", cell: (q) => <span className="text-muted-foreground">{q.supplier.name}</span> },
            { key: "status", header: "Status", cell: (q) => <Badge variant="secondary">{humanize(q.status)}</Badge> },
            { key: "items", header: "Items", align: "right", cell: (q) => q.items.length },
            {
              key: "actions",
              header: "",
              cell: (q) => (
                <>
                  {QUOTATION_NEXT[q.status].length > 0 && (
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        }
                      />
                      <DropdownMenuContent align="end">
                        {QUOTATION_NEXT[q.status].map((status) => (
                          <DropdownMenuItem key={status} onClick={() => updateStatus.mutate({ id: q.id, status })}>
                            Mark {status.toLowerCase()}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </>
              ),
            },
          ]}
        />
      ) : (
        <EmptyState
          title="No quotations recorded yet"
          description="Log a supplier's quoted price to compare it against others for the same ingredient."
        />
      )}
    </Card>
  );
}

function SupplierInvoicesSection({ branchId }: { branchId: string | null }) {
  const { data: invoices, isLoading } = useSupplierInvoices(branchId);

  return (
    <Card className="overflow-hidden p-0">
      <div className="flex items-center justify-between border-b border-border p-4">
        <div>
          <h2 className="font-heading text-[1.05rem] font-semibold">Vendor invoices</h2>
          <p className="text-xs text-muted-foreground">Track what suppliers have billed and what&apos;s been paid</p>
        </div>
        <CreateInvoiceDialog branchId={branchId} />
      </div>
      {isLoading ? (
        <div className="flex flex-col gap-2 p-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-10 rounded-lg" />
          ))}
        </div>
      ) : invoices && invoices.length > 0 ? (
        <DataTable
          rows={invoices}
          rowKey={(inv) => inv.id}
          columns={[
            { key: "invoice", header: "Invoice #", cell: (inv) => <span className="font-medium">{inv.invoiceNumber}</span> },
            { key: "supplier", header: "Supplier", cell: (inv) => <span className="text-muted-foreground">{inv.supplier.name}</span> },
            { key: "status", header: "Status", cell: (inv) => <Badge variant={INVOICE_BADGE[inv.status]}>{humanize(inv.status)}</Badge> },
            { key: "total", header: "Total", align: "right", cell: (inv) => formatCurrency(Number(inv.totalAmount)) },
            { key: "paid", header: "Paid", align: "right", cell: (inv) => formatCurrency(Number(inv.amountPaid)) },
            {
              key: "actions",
              header: "",
              cell: (inv) => (
                <>
                  {(inv.status === "UNPAID" || inv.status === "PARTIALLY_PAID") && (
                    <RecordPaymentDialog branchId={branchId} invoice={inv} />
                  )}
                </>
              ),
            },
          ]}
        />
      ) : (
        <EmptyState
          title="No vendor invoices yet"
          description="Add an invoice a supplier has billed you to start tracking payments against it."
        />
      )}
    </Card>
  );
}

export default function ProcurementPage() {
  return (
    <FeatureGate feature="procurement">
      <ProcurementPageContent />
    </FeatureGate>
  );
}

function ProcurementPageContent() {
  const { branchId } = useBranch();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-6">
        <PurchaseRequestsSection branchId={branchId} />
        <QuotationsSection branchId={branchId} />
        <SupplierInvoicesSection branchId={branchId} />
      </div>
    </div>
  );
}
