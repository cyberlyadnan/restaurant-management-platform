import { cn } from "@/lib/utils";

/** The mark: a cloche whose dome is a pulse line. */
export function LogoMark({ size = 34, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 34 34" className={cn("shrink-0", className)} aria-hidden>
      <rect width="34" height="34" rx="10" fill="#f2a93b" />
      <path d="M7 21.5a10 10 0 0 1 20 0" fill="none" stroke="#1c1203" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M11.5 21.5h3l1.6-4.4 2.6 6.8 1.5-2.4h2.4" fill="none" stroke="#1c1203" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6 26h22M17 8.6v2" stroke="#1c1203" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({
  className,
  size = 34,
  showText = true,
  collapsed = false,
  tone = "auto",
}: {
  className?: string;
  size?: number;
  showText?: boolean;
  collapsed?: boolean;
  /** "light" for the always-dark sidebar and footers. */
  tone?: "auto" | "light";
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <LogoMark size={size} />
      {showText && !collapsed && (
        <span className={cn("font-heading text-lg font-bold tracking-tight", tone === "light" ? "text-white" : "text-foreground")}>
          RestroPulse
        </span>
      )}
    </span>
  );
}
