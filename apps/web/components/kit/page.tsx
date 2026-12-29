import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: React.ReactNode;
  /** Actions, right-aligned on wide screens. */
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-[1.75rem]">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {children && <div className="flex max-w-full min-w-0 flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Panel({
  title,
  description,
  action,
  className,
  bodyClassName,
  children,
  flush = false,
}: {
  title?: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
  /** No body padding, for tables and lists that run to the edge. */
  flush?: boolean;
}) {
  return (
    <section className={cn("flex min-w-0 flex-col rounded-2xl border bg-card shadow-card", flush && "overflow-hidden", className)}>
      {(title || action) && (
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-5 pt-5">
          <div className="min-w-0">
            {title && <h2 className="font-heading text-[1.05rem] leading-snug font-semibold">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={cn("min-w-0 flex-1", flush ? (title || action) && "pt-3" : "p-5", title && !flush && "pt-4", bodyClassName)}>{children}</div>
    </section>
  );
}

/** Percentage move with its comparison spelled out. `better` says which way is good. */
export function Delta({
  now,
  before,
  label,
  better = "up",
}: {
  now: number | null | undefined;
  before: number | null | undefined;
  label: string;
  better?: "up" | "down" | "neutral";
}) {
  if (now == null || !before) return <span className="text-xs text-muted-foreground">No {label.replace(/^vs /, "")} to compare</span>;
  const change = ((now - before) / Math.abs(before)) * 100;
  const flat = Math.abs(change) < 0.5;
  const good = better === "neutral" ? null : change > 0 === (better === "up");
  const Icon = change > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1 text-xs text-muted-foreground">
      {flat ? (
        <span className="font-medium text-foreground">Level</span>
      ) : (
        <span
          className={cn(
            "inline-flex items-center font-medium tabular-nums",
            good === null ? "text-foreground" : good ? "text-success" : "text-destructive",
          )}
        >
          <Icon className="size-3.5" aria-label={change > 0 ? "Up" : "Down"} />
          {Math.abs(change).toFixed(Math.abs(change) < 10 ? 1 : 0)}%
        </span>
      )}
      {label}
    </span>
  );
}

export function Stat({
  label,
  value,
  icon: Icon,
  children,
  className,
}: {
  label: string;
  value: React.ReactNode;
  icon?: LucideIcon;
  /** A Delta or a short note. */
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col rounded-2xl border bg-card p-4 shadow-card sm:p-5", className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm leading-snug text-muted-foreground">{label}</p>
        {Icon && (
          <span className="-mt-1 -mr-1 hidden size-9 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_oklab,var(--tone,var(--primary))_13%,transparent)] text-(--tone,var(--primary)) min-[420px]:flex">
            <Icon className="size-[1.15rem]" strokeWidth={2} />
          </span>
        )}
      </div>
      <p className="mt-2 font-heading text-[1.6rem] leading-none font-semibold tracking-tight break-words sm:text-[1.85rem]">{value}</p>
      {children && <div className="mt-2.5 text-xs text-muted-foreground">{children}</div>}
    </div>
  );
}

/** Four figures that belong together. Each place in the row keeps its own colour. */
export function StatStrip({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 [&>:nth-child(4n+1)]:[--tone:var(--chart-1)] [&>:nth-child(4n+2)]:[--tone:var(--warning)] [&>:nth-child(4n+3)]:[--tone:var(--chart-3)] [&>:nth-child(4n+4)]:[--tone:var(--chart-4)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  children,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      {Icon && <span className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground"><Icon className="size-6" strokeWidth={1.8} /></span>}
      <p className="font-heading text-base font-semibold">{title}</p>
      {children && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadError({ error, retry }: { error: unknown; retry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center px-6 py-14 text-center">
      <p className="font-heading text-base font-semibold">This did not load</p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        {error instanceof Error ? error.message : "Check your connection and try again."}
      </p>
      {retry && (
        <button type="button" onClick={retry} className="mt-3 text-sm font-medium text-primary hover:underline">
          Try again
        </button>
      )}
    </div>
  );
}

/** Loading, failure and data in one place, so pages only write the success case. */
export function Async<T>({
  query,
  children,
  rows = 4,
}: {
  query: { data: T | undefined; error: unknown; refetch: () => unknown };
  children: (data: T) => React.ReactNode;
  rows?: number;
}) {
  if (query.data !== undefined) return <>{children(query.data)}</>;
  if (query.error) return <LoadError error={query.error} retry={() => query.refetch()} />;
  return (
    <div className="space-y-3 p-5" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-10 w-full rounded-lg" />
      ))}
    </div>
  );
}

const TONES = {
  neutral: "bg-secondary text-secondary-foreground",
  good: "bg-success/12 text-success",
  warn: "bg-warning/14 text-warning",
  bad: "bg-destructive/12 text-destructive",
  info: "bg-chart-3/12 text-chart-3",
} as const;
export type Tone = keyof typeof TONES;

export function Pill({ tone = "neutral", className, children }: { tone?: Tone; className?: string; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex h-6 w-fit shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-medium whitespace-nowrap", TONES[tone], className)}>
      {children}
    </span>
  );
}
