import type { SubscriptionPaymentMethod } from "@nodedr-restaurant/types";
import { NativeSelect } from "@/components/kit/form";
import { Pill, type Tone } from "@/components/kit/page";
import { humanize } from "@/lib/format";

const TONE: Record<string, Tone> = {
  ACTIVE: "good", PAID: "good", SUCCESS: "good", TRIAL: "info", PENDING_APPROVAL: "warn", PENDING_PAYMENT: "warn", ISSUED: "warn",
  PAST_DUE: "bad", EXPIRED: "bad", SUSPENDED: "bad", FAILED: "bad",
};
const LABEL: Record<string, string> = { PENDING_PAYMENT: "Awaiting payment", ISSUED: "Unpaid", SUCCESS: "Received", TRIAL: "On trial" };

export function StatusPill({ status }: { status: string }) {
  return <Pill tone={TONE[status] ?? "neutral"}>{LABEL[status] ?? humanize(status)}</Pill>;
}

export const shortDate = (value: string | Date | null | undefined) =>
  value ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";

export const daysUntil = (value: string) => Math.ceil((new Date(value).getTime() - Date.now()) / 86_400_000);

export const PAYMENT_METHODS: Record<SubscriptionPaymentMethod, string> = {
  MANUAL_UPI: "UPI",
  MANUAL_BANK_TRANSFER: "Bank transfer",
  MANUAL_CASH: "Cash",
  MANUAL_CHEQUE: "Cheque",
  RAZORPAY: "Razorpay",
  STRIPE: "Stripe",
};
export function MethodSelect({ id, value, onChange }: { id?: string; value: SubscriptionPaymentMethod; onChange: (method: SubscriptionPaymentMethod) => void }) {
  return (
    <NativeSelect id={id} value={value} onChange={(e) => onChange(e.target.value as SubscriptionPaymentMethod)}>
      {Object.entries(PAYMENT_METHODS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </NativeSelect>
  );
}
