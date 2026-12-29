"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { io } from "socket.io-client";
import { wsUrl } from "@/lib/ws";

// One socket connection per mounted consumer, joined to the branch's room
// server-side (see backend RealtimeGateway). Invalidates the relevant
// TanStack Query caches on push events instead of polling — this is what
// lets KDS/table screens update instantly across terminals.
export function useRealtime(branchId: string | null) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!branchId) return;

    const socket = io(wsUrl(), { query: { branchId }, withCredentials: true });

    const invalidate = (keys: string[][]) => {
      keys.forEach((key) => queryClient.invalidateQueries({ queryKey: key }));
    };

    // Whatever happened while the phone was asleep or off the Wi-Fi.
    socket.on("connect", () => invalidate([["alerts"], ["kds"], ["service-requests"]]));
    socket.on("kot.created", () => invalidate([["alerts"], ["kds"], ["dashboard"]]));
    socket.on("kot.updated", () => invalidate([["alerts"], ["kds"], ["dashboard"], ["floors", branchId]]));
    socket.on("table.updated", () => invalidate([["floors", branchId]]));
    socket.on("table.layout.updated", () => invalidate([["floors", branchId]]));
    socket.on("order.created", () => invalidate([["dashboard"], ["floors", branchId]]));
    socket.on("order.updated", () => invalidate([["dashboard"], ["floors", branchId]]));
    socket.on("service.requested", () => invalidate([["alerts"], ["service-requests"]]));
    socket.on("alert.accepted", () => invalidate([["alerts"], ["service-requests"]]));
    socket.on("service.resolved", () => invalidate([["alerts"], ["service-requests"]]));
    // Higher-plan modules say which list went stale, so this file need not know them.
    socket.on("data.changed", ({ key }: { key: string }) => invalidate([["alerts"], [key]]));
    socket.on("delivery.updated", () => invalidate([["deliveries"]]));

    return () => {
      socket.disconnect();
    };
  }, [branchId, queryClient]);
}
