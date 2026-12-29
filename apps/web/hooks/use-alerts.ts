"use client";

import { alertText, type AlertKind, type StaffAlert } from "@nodedr-restaurant/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useBranch } from "./use-branch";

/** The notifications the ringing already covers, so the bell does not chime on top. */
export const RINGING_TYPES = new Set(["service.requested", "payment.claimed", "order.new", "order.ready", "online-order.created"]);

/** Which alerts a role can get, in the order the settings list them. */
export function alertKinds(permissions: readonly string[] = []): AlertKind[] {
  return [
    permissions.includes("tables.manage") && "call",
    (permissions.includes("tables.manage") || permissions.includes("orders.create")) && "ready",
    permissions.includes("kds.manage") && "order",
    permissions.includes("orders.create") && "online",
  ].filter((kind) => !!kind) as AlertKind[];
}

export function useAlerts() {
  const { branchId } = useBranch();
  return useQuery({
    queryKey: ["alerts", branchId],
    queryFn: () => api.get<StaffAlert[]>(`/alerts?branchId=${branchId}`),
    enabled: !!branchId,
    // The socket brings news at once. This is for the 45 seconds after which a
    // call moves on to everyone, also when another tab is in front.
    refetchInterval: 10_000,
    refetchIntervalInBackground: true,
  });
}

/** "I'm coming" for a call or ready food, "Accept" for a kitchen ticket. */
export function useTakeAlert() {
  const { branchId } = useBranch();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ kind, id }: StaffAlert) =>
      kind === "order"
        ? api.patch<unknown>(`/kds/tickets/${id}/status?branchId=${branchId}`, { status: "ACCEPTED" }).then(() => null)
        : api.post<{ accepted: boolean; by: string | null }>(`/alerts/${kind}/${id}/accept?branchId=${branchId}`),
    onSuccess: (result, alert) => {
      queryClient.setQueryData<StaffAlert[]>(["alerts", branchId], (list) => list?.filter((a) => a.id !== alert.id || a.kind !== alert.kind));
      ["alerts", "service-requests", "kds", "floors"].forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
      if (result && !result.accepted) toast(result.by ? `${result.by} already has it` : "This one is already done");
      else toast.success(alertText(alert), { description: alert.kind === "order" ? "Accepted" : "Everyone knows you have it" });
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "That did not go through. Please try again."),
  });
}
