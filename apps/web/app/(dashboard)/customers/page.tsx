"use client";

import { Cake, MessageCircle, QrCode, Search, UsersRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AddCustomerDialog } from "@/components/customers/add-customer-dialog";
import { FeatureGate } from "@/components/kit/feature-gate";
import { Async, EmptyState, PageHeader, Panel, Pill } from "@/components/kit/page";
import { DataTable } from "@/components/kit/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useBranch } from "@/hooks/use-branch";
import { useCustomers, type Customer } from "@/hooks/use-customers";
import { useSettings } from "@/hooks/use-settings";
import { count, formatCurrency } from "@/lib/format";
import { whatsappLink } from "@/lib/whatsapp";

export default function GuestsPage() {
  return <FeatureGate feature="crm"><Guests /></FeatureGate>;
}

function formatBirthday(iso: string | null) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
}

function Guests() {
  const { branchId } = useBranch();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const query = useCustomers(branchId, search.trim() || undefined);
  const { data: settings } = useSettings(branchId);
  const restaurantName = settings?.restaurant.name ?? "our restaurant";

  return (
    <>
      <PageHeader title="Guests" description="Everyone whose number you have, including table QR check-ins, birthdays and points.">
        <AddCustomerDialog branchId={branchId} />
      </PageHeader>
      <Panel flush bodyClassName="pt-0">
        <div className="relative border-b p-4">
          <Search className="pointer-events-none absolute top-1/2 left-7 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" aria-label="Find a guest" placeholder="Name, phone or email" className="max-w-sm pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Async query={query}>
          {(guests) =>
            guests.length === 0 ? (
              <EmptyState icon={UsersRound} title={search ? "Nobody by that name" : "No guests yet"}>{search ? "Check the spelling or search by phone number." : "Guests who scan a table QR or share their number while billing appear here."}</EmptyState>
            ) : (
              <DataTable<Customer>
                rows={guests}
                rowKey={(g) => g.id}
                onRowClick={(g) => router.push(`/customers/${g.id}`)}
                columns={[
                  {
                    key: "name",
                    header: "Guest",
                    sort: (g) => g.name ?? "",
                    cell: (g) => (
                      <div className="flex flex-wrap items-center gap-2">
                        <div>
                          <span className="font-medium">{g.name ?? "No name"}</span>
                          {g.allergies && <span className="block text-xs text-destructive">Allergic to {g.allergies}</span>}
                        </div>
                        {(g.source === "QR_TABLE" || g.lastQrCheckInAt) && (
                          <Pill tone="info"><QrCode className="size-3" /> QR</Pill>
                        )}
                      </div>
                    ),
                  },
                  { key: "phone", header: "Phone", cell: (g) => <span className="tabular-nums">{g.phone ?? "—"}</span> },
                  {
                    key: "birthday",
                    header: "Birthday",
                    from: "md",
                    sort: (g) => g.birthday ?? "",
                    cell: (g) => {
                      const bday = formatBirthday(g.birthday);
                      return bday ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                          <Cake className="size-3.5 text-marigold-600" /> {bday}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      );
                    },
                  },
                  { key: "points", header: "Points", align: "right", sort: (g) => g.loyaltyPoints, cell: (g) => count(g.loyaltyPoints) },
                  { key: "credit", header: "Store credit", from: "lg", align: "right", sort: (g) => Number(g.walletBalance), cell: (g) => (Number(g.walletBalance) ? formatCurrency(g.walletBalance) : "—") },
                  {
                    key: "offer",
                    header: "",
                    align: "right",
                    cell: (g) =>
                      g.phone ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation();
                            const firstName = g.name?.split(" ")[0] ?? "there";
                            const text = `Hi ${firstName}, thanks for visiting ${restaurantName}! We have special offers waiting for you on your next dine-in.`;
                            window.open(whatsappLink(g.phone, text), "_blank", "noopener");
                          }}
                        >
                          <MessageCircle className="size-3.5" /> Share offer
                        </Button>
                      ) : null,
                  },
                ]}
              />
            )
          }
        </Async>
      </Panel>
    </>
  );
}
