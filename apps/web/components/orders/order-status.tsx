import { Pill, type Tone } from "@/components/kit/page";
import { humanize } from "@/lib/format";

const TONE: Record<string, Tone> = { OPEN: "info", PARTIALLY_PAID: "warn", PAID: "good", CANCELLED: "bad", REFUNDED: "neutral" };

export function OrderStatus({ status }: { status: string }) {
  return <Pill tone={TONE[status] ?? "neutral"}>{humanize(status)}</Pill>;
}
