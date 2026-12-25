import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export function Quantity({
  value,
  onChange,
  label,
  className,
}: {
  value: number;
  onChange: (delta: 1 | -1) => void;
  label: string;
  className?: string;
}) {
  const button = "flex size-9 items-center justify-center rounded-md outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring";
  return (
    <div className={cn("inline-flex shrink-0 items-center rounded-lg border bg-card", className)} role="group" aria-label={`Quantity of ${label}`}>
      <button type="button" className={button} onClick={() => onChange(-1)} aria-label={`One less ${label}`}>
        <Minus className="size-4" />
      </button>
      <span className="w-6 text-center text-sm font-semibold tabular-nums">{value}</span>
      <button type="button" className={button} onClick={() => onChange(1)} aria-label={`One more ${label}`}>
        <Plus className="size-4" />
      </button>
    </div>
  );
}
