"use client";

import type { ZReportDto } from "@nodedr-restaurant/types";
import { ArrowUpRight, ChevronDown, FileText, Lock, LockOpen } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useCurrentShift } from "@/hooks/use-shifts";
import { formatCurrency } from "@/lib/format";
import { CashMovementDialog } from "./cash-movement-dialog";
import { CloseShiftDialog } from "./close-shift-dialog";
import { OpenShiftDialog } from "./open-shift-dialog";
import { XReportDialog } from "./x-report-dialog";
import { ZReportDialog } from "./z-report-dialog";

interface ShiftStatusWidgetProps {
  branchId: string | null;
}

export function ShiftStatusWidget({ branchId }: ShiftStatusWidgetProps) {
  const { data: shift, isLoading } = useCurrentShift(branchId);

  const [openShiftOpen, setOpenShiftOpen] = useState(false);
  const [cashMovementOpen, setCashMovementOpen] = useState(false);
  const [xReportOpen, setXReportOpen] = useState(false);
  const [closeShiftOpen, setCloseShiftOpen] = useState(false);
  const [zReportOpen, setZReportOpen] = useState(false);
  const [latestZReport, setLatestZReport] = useState<ZReportDto | null>(null);

  const handleShiftClosed = (report: ZReportDto) => {
    setLatestZReport(report);
    setZReportOpen(true);
  };

  if (isLoading) return <div className="h-9 w-56 animate-pulse rounded-lg bg-muted" />;

  return (
    <>
      {shift ? (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <p className="mr-1 flex items-center gap-2">
            <span className="size-2 rounded-full bg-success" />
            <span className="max-sm:hidden">
              {shift.openedByName} since {new Date(shift.openedAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })},
            </span>
            <span className="font-semibold tabular-nums">{formatCurrency(shift.expectedCash)}</span> in the drawer
          </p>
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline" size="sm" />}>
              Drawer <ChevronDown />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56">
              <DropdownMenuItem onClick={() => setCashMovementOpen(true)}><ArrowUpRight /> Cash in or out</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setXReportOpen(true)}><FileText /> X report so far</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setCloseShiftOpen(true)}><Lock /> Close shift and count</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <Button variant="outline" onClick={() => setOpenShiftOpen(true)}><LockOpen /> Open the cash drawer</Button>
          <span className="text-muted-foreground max-md:hidden">Count the opening cash to match it at closing time.</span>
        </div>
      )}

      {/* Dialog Modals */}
      <OpenShiftDialog
        open={openShiftOpen}
        onOpenChange={setOpenShiftOpen}
        branchId={branchId}
      />

      {shift && (
        <>
          <CashMovementDialog
            open={cashMovementOpen}
            onOpenChange={setCashMovementOpen}
            branchId={branchId}
            shiftId={shift.id}
            currentExpectedCash={shift.expectedCash}
          />
          <XReportDialog
            open={xReportOpen}
            onOpenChange={setXReportOpen}
            branchId={branchId}
            shiftId={shift.id}
          />
          <CloseShiftDialog
            open={closeShiftOpen}
            onOpenChange={setCloseShiftOpen}
            branchId={branchId}
            shiftId={shift.id}
            onShiftClosed={handleShiftClosed}
          />
        </>
      )}

      <ZReportDialog
        open={zReportOpen}
        onOpenChange={setZReportOpen}
        report={latestZReport}
      />
    </>
  );
}
