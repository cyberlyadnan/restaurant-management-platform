"use client";

import { useKitchenPerformance } from "@/hooks/use-kds";

/** Average minutes from order to ready, per station, on one quiet line. */
export function PerformanceWidget({ branchId }: { branchId: string | null }) {
  const { data } = useKitchenPerformance(branchId);
  if (!data?.length) return null;
  return (
    <p className="text-sm text-muted-foreground">
      Average today:{" "}
      {data.map((row, index) => (
        <span key={row.stationId}>
          {index > 0 && ", "}
          {row.stationName} <span className="font-medium text-foreground tabular-nums">{Math.round(row.avgMinutesToReady)} min</span>
        </span>
      ))}
    </p>
  );
}
