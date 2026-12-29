import { cn } from "@/lib/utils";

/** The studio behind the product, at the foot of every public page. */
export function MadeBy({ className }: { className?: string }) {
  return (
    <span className={cn("whitespace-nowrap", className)}>
      Developed by <a href="https://www.growthtechnos.com" target="_blank" rel="noopener" className="font-semibold underline-offset-4 hover:underline">Growth Technos</a>
    </span>
  );
}
