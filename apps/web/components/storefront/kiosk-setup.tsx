"use client";

import { Copy, ExternalLink, TabletSmartphone } from "lucide-react";
import { toast } from "sonner";
import { Panel } from "@/components/kit/page";
import { StyledQr } from "@/components/kit/styled-qr";
import { Button, buttonVariants } from "@/components/ui/button";
import { useBranchMutation } from "@/hooks/use-branch-api";
import { copyText } from "@/lib/copy";

const STEPS = ["Scan the code with the tablet's camera, or open the link on it.", "In the browser menu choose Add to Home Screen, then open it from there.", "Turn on Guided Access (iPad) or Screen pinning (Android) so guests stay on this screen."];

export function KioskSetup() {
  const link = useBranchMutation<boolean, { path: string }>((renew) => ({ method: "post", path: "/kiosk/link", body: { renew } }));
  const url = link.data && `${window.location.origin}${link.data.path}`;
  return (
    <Panel title="Self-order kiosk" description="Guests order on a tablet, get a number and pay at the counter or by UPI.">
      <div className="grid items-center gap-8 md:grid-cols-[1fr_auto]">
        <ol className="space-y-3 text-sm">
          {STEPS.map((step, i) => <li key={step} className="flex gap-3"><span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">{i + 1}</span> {step}</li>)}
        </ol>
        {url ? (
          <div className="flex items-center gap-4">
            <StyledQr value={url} className="size-36 rounded-xl ring-1 ring-border" />
            <div className="flex flex-col items-start gap-2">
              <a href={url} target="_blank" rel="noreferrer" className={buttonVariants()}><ExternalLink /> Open kiosk</a>
              <Button variant="outline" onClick={() => copyText(url).then(() => toast.success("Link copied"))}><Copy /> Copy link</Button>
              <Button variant="ghost" size="sm" disabled={link.isPending} onClick={() => confirm("Every tablet using the current link will stop working. Make a new link?") && link.mutate(true)}>Make a new link</Button>
            </div>
          </div>
        ) : (
          <Button size="lg" disabled={link.isPending} onClick={() => link.mutate(false)}><TabletSmartphone /> Set up a tablet</Button>
        )}
      </div>
    </Panel>
  );
}
