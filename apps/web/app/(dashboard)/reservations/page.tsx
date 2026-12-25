"use client";

import type { ReservationStatusDto } from "@nodedr-restaurant/types";
import { CalendarClock, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { FeatureGate } from "@/components/kit/feature-gate";
import { NativeSelect } from "@/components/kit/form";
import { Async, EmptyState, PageHeader, Panel } from "@/components/kit/page";
import { AddReservationDialog } from "@/components/reservations/add-reservation-dialog";
import { tableName } from "@/components/tables/table-status";
import { useBranch } from "@/hooks/use-branch";
import { useReservations, useUpdateReservationStatus, type Reservation } from "@/hooks/use-reservations";
import { useFloors } from "@/hooks/use-tables";
import { formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { whatsappLink } from "@/lib/whatsapp";

const STATUS: { value: ReservationStatusDto; label: string; className?: string }[] = [
  { value: "RESERVED", label: "To confirm", className: "text-warning" },
  { value: "CONFIRMED", label: "Confirmed", className: "text-success" },
  { value: "ARRIVED", label: "Arrived", className: "text-success" },
  { value: "COMPLETED", label: "Done" },
  { value: "CANCELLED", label: "Cancelled", className: "text-destructive" },
  { value: "NO_SHOW", label: "Did not come", className: "text-destructive" },
];
const EXPECTED: ReservationStatusDto[] = ["RESERVED", "CONFIRMED", "ARRIVED"];

function dayTitle(date: Date): string {
  const start = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const away = Math.round((start(date) - start(new Date())) / 86_400_000);
  const text = date.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
  return away === 0 ? `Today, ${text}` : away === 1 ? `Tomorrow, ${text}` : text;
}

export default function ReservationsPage() {
  return <FeatureGate feature="reservations"><Reservations /></FeatureGate>;
}

function Reservations() {
  const { branchId } = useBranch();
  const query = useReservations(branchId);
  const { data: floors } = useFloors(branchId);
  const update = useUpdateReservationStatus(branchId);
  return (
    <>
      <PageHeader title="Reservations" description="Who is coming, when, and where they will sit.">
        <AddReservationDialog branchId={branchId} tables={floors?.flatMap((f) => f.tables) ?? []} />
      </PageHeader>
      <Async query={query}>
        {(reservations) => {
          const days = new Map<string, Reservation[]>();
          for (const r of [...reservations].sort((a, b) => a.reservedAt.localeCompare(b.reservedAt))) {
            const key = new Date(r.reservedAt).toDateString();
            days.set(key, [...(days.get(key) ?? []), r]);
          }
          if (days.size === 0) return <Panel><EmptyState icon={CalendarClock} title="No bookings ahead">Take a booking and the table is held on the floor plan.</EmptyState></Panel>;
          return (
            <div className="space-y-5">
              {[...days].map(([key, list]) => {
                const covers = list.filter((r) => EXPECTED.includes(r.status)).reduce((sum, r) => sum + r.guestCount, 0);
                return (
                  <Panel key={key} flush title={dayTitle(new Date(key))} description={`${covers} guests expected`}>
                    <ul className="divide-y">
                      {list.map((r) => {
                        const status = STATUS.find((s) => s.value === r.status)!;
                        const when = new Date(r.reservedAt);
                        return (
                          <li key={r.id} className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-3.5">
                            <span className="w-20 font-heading text-base font-semibold tabular-nums">{formatTime(when)}</span>
                            <div className="min-w-40 flex-1">
                              <p className="font-medium">{r.customerName}</p>
                              <p className="text-sm text-muted-foreground">{r.guestCount} guests{r.table ? `, ${tableName(r.table)}` : ", no table yet"}{r.phone && `, ${r.phone}`}</p>
                              {r.specialRequests && <p className="mt-0.5 text-sm">{r.specialRequests}</p>}
                            </div>
                            {r.phone && EXPECTED.includes(r.status) && (
                              <a
                                href={whatsappLink(r.phone, `Hello ${r.customerName}, your table for ${r.guestCount} is booked for ${dayTitle(when)} at ${formatTime(when)}. See you soon!`)}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                              >
                                <MessageCircle className="size-4" /> Send details
                              </a>
                            )}
                            <NativeSelect
                              aria-label={`Status for ${r.customerName}`}
                              className={cn("w-36 font-medium", status.className)}
                              value={r.status}
                              onChange={(e) => update.mutate({ id: r.id, status: e.target.value as ReservationStatusDto }, { onError: (error) => toast.error(error.message) })}
                            >
                              {STATUS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                            </NativeSelect>
                          </li>
                        );
                      })}
                    </ul>
                  </Panel>
                );
              })}
            </div>
          );
        }}
      </Async>
    </>
  );
}
