"use client";

import { Search, UsersRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AddCustomerDialog } from "@/components/customers/add-customer-dialog";
import { FeatureGate } from "@/components/kit/feature-gate";
import { Async, EmptyState, PageHeader, Panel } from "@/components/kit/page";
import { DataTable } from "@/components/kit/table";
import { Input } from "@/components/ui/input";
import { useBranch } from "@/hooks/use-branch";
import { useCustomers, type Customer } from "@/hooks/use-customers";
import { count, formatCurrency } from "@/lib/format";

export default function GuestsPage() {
  return <FeatureGate feature="crm"><Guests /></FeatureGate>;
}

function Guests() {
  const { branchId } = useBranch();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const query = useCustomers(branchId, search.trim() || undefined);
  return (
    <>
      <PageHeader title="Guests" description="Everyone whose number you have, with their points and what they like.">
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
              <EmptyState icon={UsersRound} title={search ? "Nobody by that name" : "No guests yet"}>{search ? "Check the spelling or search by phone number." : "Add a phone number while billing and the guest appears here."}</EmptyState>
            ) : (
              <DataTable<Customer>
                rows={guests}
                rowKey={(g) => g.id}
                onRowClick={(g) => router.push(`/customers/${g.id}`)}
                columns={[
                  { key: "name", header: "Guest", sort: (g) => g.name ?? "", cell: (g) => <><span className="font-medium">{g.name ?? "No name"}</span>{g.allergies && <span className="block text-xs text-destructive">Allergic to {g.allergies}</span>}</> },
                  { key: "phone", header: "Phone", cell: (g) => <span className="tabular-nums">{g.phone ?? "—"}</span> },
                  { key: "email", header: "Email", from: "lg", cell: (g) => <span className="text-muted-foreground">{g.email ?? "—"}</span> },
                  { key: "points", header: "Points", align: "right", sort: (g) => g.loyaltyPoints, cell: (g) => count(g.loyaltyPoints) },
                  { key: "credit", header: "Store credit", from: "md", align: "right", sort: (g) => Number(g.walletBalance), cell: (g) => (Number(g.walletBalance) ? formatCurrency(g.walletBalance) : "—") },
                ]}
              />
            )
          }
        </Async>
      </Panel>
    </>
  );
}
