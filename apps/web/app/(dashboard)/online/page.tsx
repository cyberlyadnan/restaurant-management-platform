"use client";

import type { SiteDto } from "@nodedr-restaurant/types";
import { useState } from "react";
import { FeatureGate } from "@/components/kit/feature-gate";
import { Segmented } from "@/components/kit/form";
import { Async, PageHeader } from "@/components/kit/page";
import { OrderInbox } from "@/components/storefront/inbox";
import { KioskSetup } from "@/components/storefront/kiosk-setup";
import { SiteEditor } from "@/components/storefront/site-editor";
import { hasPermission, useCurrentUser } from "@/hooks/use-auth";
import { useBranch } from "@/hooks/use-branch";
import { useBranchQuery } from "@/hooks/use-branch-api";
import { useEntitlements } from "@/hooks/use-entitlements";
import { useSettings } from "@/hooks/use-settings";

export default function OnlinePage() {
  return (
    <FeatureGate feature="storefront">
      <Online />
    </FeatureGate>
  );
}

function Online() {
  const { branchId } = useBranch();
  const { has } = useEntitlements();
  const canManage = hasPermission(useCurrentUser().data?.user, "settings.manage");
  const [view, setView] = useState<"orders" | "website" | "kiosk">("orders");
  const site = useBranchQuery<SiteDto>("storefront", "/storefront", { enabled: canManage });
  const settings = useSettings(branchId);
  return (
    <>
      <PageHeader title="Online orders" description="Orders from your own page and kiosk. No commission on any of them.">
        {canManage && (
          <Segmented label="View" value={view} onChange={setView} options={[{ value: "orders", label: "Orders" }, { value: "website", label: "Website" }, ...(has("kiosk") ? [{ value: "kiosk" as const, label: "Kiosk" }] : [])]} />
        )}
      </PageHeader>
      {view === "orders" && <OrderInbox key={site.data?.prepMinutes} prepMinutes={site.data?.prepMinutes ?? 30} />}
      {view === "website" && (
        <Async query={site}>
          {(initial) => (
            <Async query={settings}>{({ restaurant, branch }) => <SiteEditor key={branch.id} initial={initial} restaurant={restaurant} branch={branch} />}</Async>
          )}
        </Async>
      )}
      {view === "kiosk" && <KioskSetup />}
    </>
  );
}
