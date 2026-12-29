import { cn } from "@/lib/utils";

/** The one figure a page is about, on the brand's own colour. */
export function HeroCard({
  label,
  value,
  note,
  progress,
  progressLabel,
  className,
  children,
}: {
  label: string;
  value: React.ReactNode;
  note?: React.ReactNode;
  /** 0 to 1. */
  progress?: number;
  progressLabel?: string;
  className?: string;
  /** Sits at the foot of the card. */
  children?: React.ReactNode;
}) {
  return (
    <section className={cn("relative isolate flex min-w-0 flex-col overflow-hidden rounded-2xl bg-hero p-5 text-white/85 shadow-card sm:p-7", className)}>
      <HeroCurve />
      <p className="text-sm">{label}</p>
      <p className="mt-2 font-heading text-[2.6rem] leading-none font-semibold tracking-tight break-words text-white sm:text-[3.25rem]">{value}</p>
      {note && <p className="mt-3 text-sm">{note}</p>}
      {progress !== undefined && (
        <div className="mt-6">
          <div role="progressbar" aria-label={progressLabel} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(progress, 1) * 100)} className="h-2 rounded-full bg-white/15">
            <div className="h-full rounded-full bg-sidebar-primary" style={{ width: `${Math.min(Math.max(progress, 0.015), 1) * 100}%` }} />
          </div>
          {progressLabel && <p className="mt-2.5 text-sm">{progressLabel}</p>}
        </div>
      )}
      {children && <div className="mt-auto pt-6">{children}</div>}
    </section>
  );
}

/** One slow bend in a slightly lighter shade, behind the figures. */
export function HeroCurve() {
  return (
    <svg aria-hidden viewBox="0 0 400 300" preserveAspectRatio="xMaxYMid slice" className="pointer-events-none absolute inset-0 -z-10 size-full" fill="none">
      <path d="M430 24C300 10 262 78 318 140s14 150-110 176" stroke="var(--hero-line)" strokeWidth="46" strokeLinecap="round" />
    </svg>
  );
}

export function HeroFigures({ items }: { items: { label: string; value: React.ReactNode }[] }) {
  return (
    <dl className="grid grid-cols-3 gap-4 border-t border-white/15 pt-4">
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="truncate text-xs">{item.label}</dt>
          <dd className="mt-1 font-heading text-lg leading-tight font-semibold break-words text-white">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
