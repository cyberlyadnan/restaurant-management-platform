import type { BillingPeriod, Plan, Prisma } from '@prisma/client';

const MONTHS: Record<BillingPeriod, number> = {
  MONTHLY: 1,
  QUARTERLY: 3,
  HALF_YEARLY: 6,
  YEARLY: 12,
  CUSTOM: 1,
};

export const periodMonths = (period: BillingPeriod) => MONTHS[period];

export function priceFor(
  plan: Pick<
    Plan,
    'monthlyPrice' | 'quarterlyPrice' | 'halfYearlyPrice' | 'yearlyPrice'
  >,
  period: BillingPeriod,
): number {
  const monthly = Number(plan.monthlyPrice);
  if (period === 'YEARLY') return Number(plan.yearlyPrice);
  if (period === 'HALF_YEARLY')
    return Number(plan.halfYearlyPrice ?? monthly * 6);
  if (period === 'QUARTERLY') return Number(plan.quarterlyPrice ?? monthly * 3);
  return monthly;
}

/** Same day n months on; 31 January + 1 month is the end of February, not 3 March. */
export function periodEnd(start: Date, period: BillingPeriod): Date {
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + MONTHS[period]);
  if (end.getUTCDate() !== start.getUTCDate()) end.setUTCDate(0);
  return end;
}

/** INV-202612-0007, gap-free per month. Call inside the transaction that inserts it. */
export async function nextInvoiceNumber(
  tx: Prisma.TransactionClient,
): Promise<string> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('subscription-invoice-number'))`;
  const prefix = `INV-${new Date().toISOString().slice(0, 7).replace('-', '')}-`;
  const last = await tx.subscriptionInvoice.findFirst({
    where: { invoiceNumber: { startsWith: prefix } },
    orderBy: { invoiceNumber: 'desc' },
    select: { invoiceNumber: true },
  });
  const seq = last ? Number(last.invoiceNumber.slice(prefix.length)) + 1 : 1;
  return prefix + String(seq).padStart(4, '0');
}

/** Drops upgrade requests nobody paid for, together with their open invoices. */
export async function withdrawPending(
  tx: Prisma.TransactionClient,
  restaurantId: string,
  keepId?: string,
) {
  const pending = await tx.subscription.findMany({
    where: {
      restaurantId,
      status: 'PENDING_PAYMENT',
      ...(keepId ? { id: { not: keepId } } : {}),
    },
    select: { id: true },
  });
  const ids = pending.map((s) => s.id);
  if (ids.length === 0) return;
  await tx.subscription.updateMany({
    where: { id: { in: ids } },
    data: { status: 'CANCELLED', cancelledAt: new Date() },
  });
  await tx.subscriptionInvoice.updateMany({
    where: { subscriptionId: { in: ids }, status: 'ISSUED' },
    data: { status: 'VOID' },
  });
}
