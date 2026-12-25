import type { TableStatusDto } from "@nodedr-restaurant/types";

/** One look for a table's state, on the floor, in billing and on the dashboard. */
export const TABLE_STATUS: Record<TableStatusDto, { label: string; dot: string; tile: string }> = {
  AVAILABLE: { label: "Free", dot: "bg-chart-muted", tile: "bg-card border-border text-foreground hover:border-primary/50" },
  OCCUPIED: { label: "Seated", dot: "bg-chart-1", tile: "bg-accent border-primary/50 text-accent-foreground hover:border-primary" },
  RESERVED: { label: "Reserved", dot: "bg-chart-3", tile: "bg-chart-3/10 border-chart-3/40 text-foreground hover:border-chart-3" },
  CLEANING: { label: "Cleaning", dot: "bg-chart-2", tile: "bg-chart-2/10 border-chart-2/40 text-foreground hover:border-chart-2" },
  OUT_OF_SERVICE: { label: "Out of service", dot: "bg-destructive", tile: "bg-muted border-dashed border-border text-muted-foreground" },
};
export const TABLE_STATUSES = Object.keys(TABLE_STATUS) as TableStatusDto[];
export const tableName = (table: { name?: string | null; number: string }) => table.name || `Table ${table.number}`;
