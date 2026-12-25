"use client";

import { Async, PageHeader, Panel } from "@/components/kit/page";
import { DataTable } from "@/components/kit/table";
import { usePlatformQuery } from "@/hooks/use-platform";
import { formatDateTime, humanize } from "@/lib/format";

interface Entry { id: string; action: string; targetType: string; metadata: Record<string, unknown> | null; createdAt: string; platformUser: { name: string } | null }

const detail = (metadata: Entry["metadata"]) =>
  Object.entries(metadata ?? {})
    .filter(([, value]) => value != null && value !== "" && !(Array.isArray(value) && value.length === 0))
    .map(([key, value]) => `${humanize(key.replace(/([A-Z])/g, "_$1"))}: ${Array.isArray(value) ? value.join(", ") : typeof value === "object" ? JSON.stringify(value) : String(value)}`)
    .join("; ");

export default function ActivityPage() {
  const query = usePlatformQuery<Entry[]>("audit-logs");
  return (
    <>
      <PageHeader title="Activity" description="What the platform team changed. The last 100 actions." />
      <Panel flush>
        <Async query={query}>
          {(rows) => (
            <DataTable<Entry>
              rows={rows}
              rowKey={(e) => e.id}
              empty="Nothing has been changed yet."
              columns={[
                { key: "when", header: "When", cell: (e) => formatDateTime(e.createdAt) },
                { key: "who", header: "Who", from: "sm", cell: (e) => e.platformUser?.name ?? "System" },
                { key: "what", header: "What", cell: (e) => <span className="font-medium">{humanize(e.action)}</span> },
                { key: "detail", header: "Details", from: "md", className: "whitespace-normal", cell: (e) => <span className="text-muted-foreground">{detail(e.metadata)}</span> },
              ]}
            />
          )}
        </Async>
      </Panel>
    </>
  );
}
