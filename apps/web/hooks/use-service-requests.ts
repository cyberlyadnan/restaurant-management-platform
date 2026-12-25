"use client";

import { useBranchMutation, useBranchQuery } from "./use-branch-api";

export type ServiceRequestType = "WAITER" | "WATER" | "BILL" | "CLEANING";
export interface ServiceRequest {
  id: string;
  type: ServiceRequestType;
  createdAt: string;
  table: { id: string; number: string; name: string | null };
}

export const REQUEST_LABEL: Record<ServiceRequestType, string> = {
  WAITER: "wants a waiter",
  WATER: "wants water",
  BILL: "wants the bill",
  CLEANING: "needs cleaning",
};

export function useServiceRequests(enabled: boolean) {
  return useBranchQuery<ServiceRequest[]>("service-requests", "/service-requests", { enabled, refetchInterval: 60_000 });
}

export function useResolveServiceRequest() {
  return useBranchMutation<string>((id) => ({ method: "post", path: `/service-requests/${id}/resolve` }), {
    invalidates: ["service-requests"],
  });
}
