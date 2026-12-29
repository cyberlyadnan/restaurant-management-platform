"use client";

import { Check, ChevronsUpDown, Store } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useBranch } from "@/hooks/use-branch";
import { cn } from "@/lib/utils";

export function BranchSwitcher({ collapsed = false }: { collapsed?: boolean }) {
  const { branchId, branches, setBranchId } = useBranch();
  const current = branches.find((b) => b.id === branchId);
  if (branches.length === 0) return null;

  const box = cn(
    "flex items-center rounded-xl border border-white/10 bg-white/[0.07] text-left text-sm font-medium text-white shadow-xs backdrop-blur-xs",
    collapsed ? "mx-auto size-10 justify-center" : "h-10 w-full gap-2.5 px-3",
  );
  const face = (
    <>
      <Store className="size-4 shrink-0 text-sidebar-primary" />
      {!collapsed && <span className="flex-1 truncate">{current?.name ?? "Choose outlet"}</span>}
    </>
  );

  if (branches.length === 1) return <div className={box}>{face}</div>;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Outlet: ${current?.name ?? "none"}. Change outlet`}
        className={cn(box, "outline-none transition-colors hover:bg-white/[0.12] focus-visible:ring-2 focus-visible:ring-sidebar-ring")}
      >
        {face}
        {!collapsed && <ChevronsUpDown className="size-3.5 shrink-0 text-sidebar-foreground/60" />}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        {branches.map((branch) => (
          <DropdownMenuItem key={branch.id} onClick={() => setBranchId(branch.id)}>
            <span className="flex-1">{branch.name}</span>
            {branch.id === branchId && <Check className="size-4 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
