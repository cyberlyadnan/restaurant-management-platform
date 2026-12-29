"use client";

import { MessageCircle, Receipt } from "lucide-react";
import { toast } from "sonner";
import type { BillActionsProps } from "@/components/pos/checkout-types";
import { Button } from "@/components/ui/button";
import { useBranchMutation } from "@/hooks/use-branch-api";
import { useEntitlements } from "@/hooks/use-entitlements";
import { useSettings } from "@/hooks/use-settings";
import { formatCurrency } from "@/lib/format";
import { whatsappLink } from "@/lib/whatsapp";
import { copyText } from "@/lib/copy";

/** WhatsApp bill and thermal print, offered once a bill exists. */
export function BillActions({ branchId, orderId, orderNumber, total }: BillActionsProps) {
  const { has } = useEntitlements();
  const { data: settings } = useSettings(branchId);
  const share = useBranchMutation<void, { path: string; phone: string | null }>(() => ({ method: "post", path: `/orders/${orderId}/share` }));
  const print = useBranchMutation(() => ({ method: "post", path: `/printing/orders/${orderId}/receipt` }), { success: "Sent to the bill printer" });

  const send = async () => {
    // Opened before the request so the browser still counts it as this tap, not a pop-up.
    const tab = window.open("", "_blank");
    try {
      const { path, phone } = await share.mutateAsync();
      const url = `${window.location.origin}${path}`;
      const text = `Thank you for visiting ${settings?.restaurant.name ?? "us"}! Your bill of ${formatCurrency(total)}: ${url}`;
      if (tab) tab.location.href = whatsappLink(phone, text);
      else {
        await copyText(url);
        toast.success(`Link to bill #${orderNumber} copied`);
      }
    } catch {
      tab?.close();
    }
  };

  return (
    <>
      {has("printing") && (
        <Button variant="outline" size="lg" disabled={print.isPending} onClick={() => print.mutate()}>
          <Receipt /> Thermal printer
        </Button>
      )}
      {has("digital_bill") && (
        <Button variant="outline" size="lg" disabled={share.isPending} onClick={send}>
          <MessageCircle /> Send on WhatsApp
        </Button>
      )}
    </>
  );
}
