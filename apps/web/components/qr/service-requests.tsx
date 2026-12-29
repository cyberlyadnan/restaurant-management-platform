"use client";

import type { SessionUser } from "@nodedr-restaurant/types";
import { Check, HandPlatter } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useEntitlements } from "@/hooks/use-entitlements";
import { REQUEST_LABEL, useResolveServiceRequest, useServiceRequests } from "@/hooks/use-service-requests";
import { timeAgo } from "@/lib/format";

/** Tables that tapped "call waiter" or payment notice on their QR menu, visible from every screen. */
export function ServiceRequests({ user }: { user?: SessionUser }) {
  const { has } = useEntitlements();
  const allowed = has("qr_ordering") && !!user?.permissions.includes("orders.create");
  const { data } = useServiceRequests(allowed);
  const resolve = useResolveServiceRequest();
  if (!allowed || !data?.length) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={`${data.length} ${data.length === 1 ? "table calling" : "tables calling"}`} className="flex h-9 items-center gap-2 rounded-lg bg-marigold-400 px-3 text-sm font-semibold text-[#1c1203] outline-none hover:bg-marigold-300 focus-visible:ring-2 focus-visible:ring-ring">
        <HandPlatter className="size-4" />
        <span className="tabular-nums">{data.length}</span>
        <span className="hidden xl:inline">{data.length === 1 ? "table calling" : "tables calling"}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        {data.map((request) => (
          <DropdownMenuItem key={request.id} closeOnClick={false} onClick={() => resolve.mutate(request.id)} className="min-h-12 items-start px-3 py-2.5">
            <span className="flex-1">
              <span className="font-medium">
                {request.table.name || `Table ${request.table.number}`}
                {request.customerName ? ` (${request.customerName})` : ""}
              </span>{" "}
              {REQUEST_LABEL[request.type]}
              {request.note && (
                <span className="mt-0.5 block text-xs font-medium text-primary">{request.note}</span>
              )}
              <span className="block text-xs text-muted-foreground">{timeAgo(request.createdAt)}{request.acceptedByName && `, ${request.acceptedByName} is on it`}</span>
            </span>
            <span className="mt-0.5 flex items-center gap-1 text-xs font-medium text-primary">
              <Check className="size-4" /> Done
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
