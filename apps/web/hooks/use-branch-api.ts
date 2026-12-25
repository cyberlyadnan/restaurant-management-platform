"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useBranch } from "./use-branch";

type Params = Record<string, string | number | undefined | null>;

export function withParams(path: string, params: Params): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  return `${path}?${search}`;
}

/** GET for the selected outlet. `key` is what mutations and the socket invalidate. */
export function useBranchQuery<T>(
  key: string,
  path: string,
  { params = {}, enabled = true, refetchInterval }: { params?: Params; enabled?: boolean; refetchInterval?: number } = {},
) {
  const { branchId } = useBranch();
  return useQuery({
    queryKey: [key, branchId, path, params],
    queryFn: () => api.get<T>(withParams(path, { ...params, branchId })),
    enabled: enabled && !!branchId,
    placeholderData: keepPreviousData,
    refetchInterval,
  });
}

/** Write for the selected outlet; refreshes `invalidates` and shows failures as a toast. */
export function useBranchMutation<TInput = void, TResult = unknown>(
  build: (input: TInput) => { method: "post" | "put" | "patch" | "delete"; path: string; body?: unknown },
  { invalidates = [], success }: { invalidates?: string[]; success?: string | ((result: TResult) => string) } = {},
) {
  const { branchId } = useBranch();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: TInput) => {
      const { method, path, body } = build(input);
      const url = withParams(path, { branchId });
      return method === "delete" ? api.delete<TResult>(url) : api[method]<TResult>(url, body);
    },
    onSuccess: (result) => {
      invalidates.forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
      if (success) toast.success(typeof success === "function" ? success(result) : success);
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Something went wrong"),
  });
}
