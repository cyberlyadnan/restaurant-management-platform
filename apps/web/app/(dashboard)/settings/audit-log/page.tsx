"use client";

import { useState } from "react";
import { FeatureGate } from "@/components/kit/feature-gate";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DataTable } from "@/components/kit/table";
import { useAuditLog, useAuditLogEntities, type AuditLogEntry } from "@/hooks/use-audit-log";
import { formatDateTime, humanize } from "@/lib/format";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 20;

interface Filters {
  entity?: string;
  from?: string;
  to?: string;
  page: number;
}

export default function AuditLogPage() {
  return (
    <FeatureGate feature="audit_log">
      <AuditLogPageContent />
    </FeatureGate>
  );
}

function AuditLogPageContent() {
  const [filters, setFilters] = useState<Filters>({ page: 1 });
  const { data, isLoading, isFetching } = useAuditLog({
    ...filters,
    pageSize: PAGE_SIZE,
  });
  const { data: entities } = useAuditLogEntities();

  const setEntityFilter = (entity: string | undefined) => setFilters((prev) => ({ ...prev, entity, page: 1 }));

  const setDateFilter = (key: "from" | "to", value: string) => setFilters((prev) => ({ ...prev, [key]: value || undefined, page: 1 }));

  const clearDates = () => setFilters((prev) => ({ ...prev, from: undefined, to: undefined, page: 1 }));

  const [shown, setShown] = useState<AuditLogEntry | null>(null);
  const goToPage = (page: number) => setFilters((prev) => ({ ...prev, page }));

  return (
    <div className="flex flex-col gap-6">
      <Card className="flex flex-col gap-5 p-6">
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-base font-semibold">Audit log</h2>
            {data ? <p className="text-sm text-muted-foreground">{data.total} entries</p> : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <EntityChip label="All" active={!filters.entity} onClick={() => setEntityFilter(undefined)} />
            {entities?.map((entity) => (
              <EntityChip key={entity} label={entity} active={filters.entity === entity} onClick={() => setEntityFilter(entity)} />
            ))}
          </div>

          <div className="grid grid-cols-2 items-end gap-3 sm:flex sm:flex-wrap">
            <div className="flex flex-col gap-2">
              <Label htmlFor="audit-from">From</Label>
              <Input
                id="audit-from"
                type="date"
                value={filters.from ?? ""}
                onChange={(e) => setDateFilter("from", e.target.value)}
                className="w-full sm:w-40"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="audit-to">To</Label>
              <Input
                id="audit-to"
                type="date"
                value={filters.to ?? ""}
                onChange={(e) => setDateFilter("to", e.target.value)}
                className="w-full sm:w-40"
              />
            </div>
            {filters.from || filters.to ? (
              <Button type="button" variant="ghost" size="sm" onClick={clearDates}>
                Clear dates
              </Button>
            ) : null}
          </div>
        </div>

        {isLoading ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12 rounded-lg" />
            ))}
          </div>
        ) : data && data.data.length > 0 ? (
          <>
            <div className="-mx-6">
              <DataTable
                rows={data.data}
                rowKey={(entry) => entry.id}
                columns={[
                  { key: "who", header: "Who", cell: (entry) => <span className="font-medium">{entry.user?.name ?? "System"}</span> },
                  { key: "action", header: "What", cell: (entry) => humanize(entry.action.split(".").pop() ?? entry.action) },
                  {
                    key: "entity",
                    header: "On",
                    cell: (entry) => (
                      <span className="text-muted-foreground">
                        {entry.entity}
                        {entry.entityId && ` #${entry.entityId.slice(-8)}`}
                      </span>
                    ),
                  },
                  {
                    key: "when",
                    header: "When",
                    cell: (entry) => <span className="text-muted-foreground">{formatDateTime(entry.createdAt)}</span>,
                  },
                  {
                    key: "details",
                    header: "",
                    align: "right",
                    cell: (entry) =>
                      entry.metadata != null && (
                        <Button variant="ghost" size="sm" onClick={() => setShown(entry)}>
                          Details
                        </Button>
                      ),
                  },
                ]}
              />
            </div>
            <Dialog open={!!shown} onOpenChange={(open) => !open && setShown(null)}>
              <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle>{shown && humanize(shown.action.split(".").pop() ?? shown.action)}</DialogTitle>
                  <DialogDescription>
                    {shown?.user?.name ?? "System"}, {shown && formatDateTime(shown.createdAt)}
                  </DialogDescription>
                </DialogHeader>
                <pre className="scroll-slim max-h-80 overflow-auto rounded-xl bg-muted p-4 text-xs">
                  {JSON.stringify(shown?.metadata, null, 2)}
                </pre>
              </DialogContent>
            </Dialog>

            <div className="flex items-center justify-between pt-2">
              <p className="text-sm text-muted-foreground">
                Page {data.page} of {data.totalPages}
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={data.page <= 1 || isFetching} onClick={() => goToPage(data.page - 1)}>
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={data.page >= data.totalPages || isFetching}
                  onClick={() => goToPage(data.page + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-2 py-16 text-center">
            <p className="text-sm font-medium text-foreground">No audit log entries yet</p>
            <p className="text-sm text-muted-foreground">Actions like staff changes, refunds, and price edits will show up here.</p>
          </div>
        )}
      </Card>
    </div>
  );
}

function EntityChip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex h-7 items-center rounded-full border px-3 text-xs font-medium transition-colors",
        active ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground",
      )}
    >
      {label}
    </button>
  );
}
