"use client";

import { ChevronLeft, ChevronRight, Printer, Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useDeferredValue, useState } from "react";
import { NativeSelect } from "@/components/kit/form";
import { Async, PageHeader, Panel } from "@/components/kit/page";
import { RangePicker, rangeLabel, useDateRange } from "@/components/kit/range";
import { DataTable, type Column } from "@/components/kit/table";
import { OrderStatus } from "@/components/orders/order-status";
import { RefundDialog } from "@/components/orders/refund-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { BillActions } from "@/editions/slots/professional";
import { useCurrentUser } from "@/hooks/use-auth";
import { useBranch } from "@/hooks/use-branch";
import { useBranchQuery } from "@/hooks/use-branch-api";
import { useOrder, type OrderDetail } from "@/hooks/use-orders";
import { count, formatCurrency, formatDateTime, humanize } from "@/lib/format";
import { openKotPrint, openReceiptPrint } from "@/lib/print";

interface PastOrder {
  id: string;
  orderNumber: string;
  type: string;
  status: string;
  guestName: string | null;
  totalAmount: string;
  createdAt: string;
  table: { number: string; name: string | null } | null;
  customer: { name: string | null; phone: string | null } | null;
  payments: { method: string; amount: string }[];
  _count: { items: number };
}

const whose = (o: Pick<PastOrder, "customer" | "guestName">) => o.customer?.name || o.guestName || o.customer?.phone || "Walk-in";
const where = (o: Pick<PastOrder, "table" | "type">) => (o.table ? o.table.name || `Table ${o.table.number}` : humanize(o.type));

const COLUMNS: Column<PastOrder>[] = [
  { key: "bill", header: "Bill", cell: (o) => <span className="font-medium">#{o.orderNumber.split("-").pop()}</span> },
  { key: "when", header: "When", className: "whitespace-normal sm:whitespace-nowrap", cell: (o) => <span className="text-muted-foreground">{formatDateTime(o.createdAt)}</span> },
  { key: "where", header: "Where", cell: where },
  { key: "guest", header: "Guest", from: "md", cell: whose },
  { key: "paid", header: "Paid by", from: "lg", cell: (o) => [...new Set(o.payments.map((p) => humanize(p.method)))].join(", ") || "—" },
  { key: "status", header: "Status", from: "sm", cell: (o) => <OrderStatus status={o.status} /> },
  { key: "total", header: "Total", align: "right", cell: (o) => <span className="font-medium">{formatCurrency(o.totalAmount)}</span> },
];

export default function OrdersPage() {
  return (
    <Suspense fallback={null}>
      <Orders />
    </Suspense>
  );
}

function Orders() {
  const router = useRouter();
  // Set when a notification points at one order.
  const linkedId = useSearchParams().get("order");
  const range = useDateRange("today");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);
  const q = useDeferredValue(search);
  const history = useBranchQuery<{ from: string; to: string; page: number; pages: number; total: number; orders: PastOrder[] }>("orders", "/orders/history", {
    params: { ...range.range, q, status, page },
  });

  return (
    <>
      <PageHeader title="Orders" description="Every bill, with reprints and refunds.">
        <RangePicker
          state={{
            ...range,
            choose: (p) => { range.choose(p); setPage(1); },
            setRange: (r) => { range.setRange(r); setPage(1); },
          }}
        />
      </PageHeader>
      <Panel flush>
        <div className="flex flex-wrap gap-2 px-5 pt-2 pb-3">
          <div className="relative min-w-52 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              aria-label="Search orders"
              placeholder="Bill number, guest or phone"
              className="pl-9"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <NativeSelect aria-label="Status" className="w-40" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">Any status</option>
            {["OPEN", "PARTIALLY_PAID", "PAID", "CANCELLED"].map((s) => (
              <option key={s} value={s}>{humanize(s)}</option>
            ))}
          </NativeSelect>
        </div>
        <Async query={history} rows={8}>
          {(data) => (
            <>
              <DataTable
                columns={COLUMNS}
                rows={data.orders}
                rowKey={(o) => o.id}
                onRowClick={(o) => setOpenId(o.id)}
                empty={q || status ? "No order matches that." : `No orders for ${rangeLabel(data)}.`}
              />
              <div className="flex items-center justify-between border-t px-5 py-3 text-sm text-muted-foreground">
                <span>{count(data.total)} orders</span>
                {data.pages > 1 && (
                  <span className="flex items-center gap-2">
                    <Button variant="outline" size="icon-sm" aria-label="Newer" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft /></Button>
                    {data.page} of {data.pages}
                    <Button variant="outline" size="icon-sm" aria-label="Older" disabled={page >= data.pages} onClick={() => setPage(page + 1)}><ChevronRight /></Button>
                  </span>
                )}
              </div>
            </>
          )}
        </Async>
      </Panel>
      <OrderSheet
        orderId={openId ?? linkedId}
        onClose={() => {
          setOpenId(null);
          if (linkedId) router.replace("/orders", { scroll: false });
        }}
      />
    </>
  );
}

function OrderSheet({ orderId, onClose }: { orderId: string | null; onClose: () => void }) {
  const { branchId } = useBranch();
  const order = useOrder(branchId, orderId);
  return (
    <Sheet open={!!orderId} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="gap-0 data-[side=right]:w-[min(28rem,94vw)] data-[side=right]:sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle>{order.data ? `Bill #${order.data.orderNumber}` : "Bill"}</SheetTitle>
          <SheetDescription>{order.data ? `${where(order.data)}, ${formatDateTime(order.data.createdAt)}` : "Loading"}</SheetDescription>
        </SheetHeader>
        <Async query={order}>{(data) => <OrderBody order={data} branchId={branchId!} />}</Async>
      </SheetContent>
    </Sheet>
  );
}

function OrderBody({ order, branchId }: { order: OrderDetail; branchId: string }) {
  const user = useCurrentUser().data?.user;
  const refunded = order.refunds.reduce((sum, r) => sum + Number(r.amount), 0);
  const refundable = Math.round((Number(order.totalAmount) - refunded) * 100) / 100;
  return (
    <>
      <div className="scroll-slim min-h-0 flex-1 space-y-5 overflow-y-auto p-4 text-sm">
        <div className="flex items-center justify-between">
          <span>{whose(order)}</span>
          <OrderStatus status={order.status} />
        </div>
        <ul className="space-y-2">
          {order.items.map((item) => (
            <li key={item.id} className="flex gap-3">
              <span className="w-6 text-muted-foreground tabular-nums">{item.quantity}×</span>
              <span className={item.status === "CANCELLED" ? "flex-1 text-muted-foreground line-through" : "flex-1"}>
                {item.nameSnapshot}
                {item.modifiers.length > 0 && <span className="block text-xs text-muted-foreground">{item.modifiers.map((m) => m.nameSnapshot).join(", ")}</span>}
              </span>
              <span className="tabular-nums">{formatCurrency(item.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <dl className="space-y-1.5 border-t pt-4">
          <Row label="Subtotal" value={formatCurrency(order.subtotal)} />
          {Number(order.discountAmount) > 0 && <Row label="Discount" value={`−${formatCurrency(order.discountAmount)}`} />}
          {Number(order.tipAmount) > 0 && <Row label="Tip" value={formatCurrency(order.tipAmount)} />}
          <Row label="GST included" value={formatCurrency(order.taxAmount)} />
          <div className="flex justify-between pt-1 font-heading text-lg font-semibold">
            <dt>Total</dt>
            <dd>{formatCurrency(order.totalAmount)}</dd>
          </div>
        </dl>
        {(order.payments.length > 0 || refunded > 0) && (
          <dl className="space-y-1.5 border-t pt-4">
            {order.payments.map((p) => <Row key={p.id} label={`Paid by ${humanize(p.method)}`} value={formatCurrency(p.amount)} />)}
            {order.refunds.map((r) => <Row key={r.id} label={`Refunded by ${humanize(r.method)}${r.reason ? `: ${r.reason}` : ""}`} value={`−${formatCurrency(r.amount)}`} />)}
          </dl>
        )}
      </div>
      <div className="grid gap-2 border-t p-4">
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" onClick={() => openReceiptPrint(order.id, branchId)}><Printer /> Bill</Button>
          <Button variant="outline" className="flex-1" onClick={() => openKotPrint(order.id, branchId)}><Printer /> KOT</Button>
          {order.status === "PAID" && refundable > 0 && user?.permissions.includes("refunds.process") && (
            <RefundDialog branchId={branchId} orderId={order.id} orderNumber={order.orderNumber} maxAmount={refundable} onAccount={order.payments.some((p) => p.method === "HOUSE_ACCOUNT")} />
          )}
        </div>
        <BillActions branchId={branchId} orderId={order.id} orderNumber={order.orderNumber} total={Number(order.totalAmount)} />
      </div>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
