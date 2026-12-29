"use client";

import { Copy, ExternalLink } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useRef } from "react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useRotateQrToken, type RestaurantTable } from "@/hooks/use-tables";
import { ApiError } from "@/lib/api";
import { downloadSvg } from "@/lib/download";
import { tableName } from "./table-status";
import { copyText } from "@/lib/copy";

export function TableQrDialog({
  table,
  branchId,
  open,
  onOpenChange,
}: {
  table: RestaurantTable;
  branchId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const rotate = useRotateQrToken(branchId);
  const svg = useRef<SVGSVGElement>(null);

  const orderUrl =
    table.qrToken && typeof window !== "undefined"
      ? `${window.location.origin}/order/${table.qrToken}`
      : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{tableName(table)} QR code</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col items-center gap-4 py-2">
          {orderUrl ? (
            <>
              <div className="rounded-2xl border border-border bg-white p-4">
                <QRCodeSVG ref={svg} value={orderUrl} size={200} />
              </div>
              <p className="max-w-xs text-center text-xs text-muted-foreground break-all">
                {orderUrl}
              </p>
            </>
          ) : (
            <p className="py-8 text-sm text-muted-foreground">
              This table has no code yet.
            </p>
          )}

          <div className="flex flex-wrap justify-center gap-2">
            {orderUrl && (
              <>
                <Button
                  variant="outline"
                  onClick={() => {
                    copyText(orderUrl);
                    toast.success("QR link copied");
                  }}
                >
                  <Copy className="size-4" /> Copy link
                </Button>
                <a
                  href={orderUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={buttonVariants({ variant: "outline" })}
                >
                  <ExternalLink className="size-4" /> Open
                </a>
                <Button variant="outline" onClick={() => svg.current && downloadSvg(svg.current, `${tableName(table)} QR.svg`)}>
                  Download
                </Button>
              </>
            )}
            <Button
              variant={orderUrl ? "outline" : "default"}
              disabled={rotate.isPending}
              onClick={() =>
                rotate.mutate(table.id, {
                  onError: (err) =>
                    toast.error(err instanceof ApiError ? err.message : "Could not generate QR code"),
                })
              }
            >
              {orderUrl ? "Generate new code" : "Generate QR code"}
            </Button>
          </div>
          {orderUrl && (
            <p className="text-center text-xs text-muted-foreground">
              A new code stops this one working, so reprint the card for this table.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
