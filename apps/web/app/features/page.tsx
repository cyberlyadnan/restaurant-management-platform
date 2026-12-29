import { BRAND } from "@/lib/brand";
import { FEATURE_CATALOG, PLAN_TIER_LABELS } from "@nodedr-restaurant/types";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { LastCall } from "@/components/marketing/closing";
import { MarketingFooter } from "@/components/marketing/marketing-footer";
import { MarketingNav } from "@/components/marketing/marketing-nav";
import { PageTop } from "@/components/marketing/page-top";
import { BillScene, CloseScene, KitchenScene, MessageScene, OutletScene, PhoneScene, StockScene } from "@/components/marketing/scenes";

export const metadata: Metadata = { title: "Features", description: `Everything ${BRAND} does, from the first order to the month's profit.` };

const GROUPS: { group: string; title: string; scene: ReactNode }[] = [
  { group: "Front of house", title: "At the counter and on the floor", scene: <BillScene /> },
  { group: "Kitchen", title: "In the kitchen", scene: <KitchenScene /> },
  { group: "Guest experience", title: "In your guest's hand", scene: <PhoneScene /> },
  { group: "Growth", title: "Bringing them back", scene: <MessageScene /> },
  { group: "Back office", title: "Behind the kitchen door", scene: <StockScene /> },
  { group: "Insights", title: "On your phone at closing", scene: <CloseScene /> },
  { group: "Enterprise", title: "Across all your outlets", scene: <OutletScene /> },
];

export default function FeaturesPage() {
  return (
    <>
      <MarketingNav />
      <main>
        <PageTop photo="marketing/copper-bowl" title="Everything it does, room by room" text="The plan beside each feature is the smallest one that has it. Every bigger plan has it too." />
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          {GROUPS.map(({ group, title, scene }) => (
            <section key={group} className="border-b py-16 last:border-0 lg:py-24">
              <h2 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h2>
              <div className="mt-8 grid items-start gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
                <div className="flex min-h-80 items-center justify-center rounded-3xl bg-accent p-6 sm:p-10 lg:sticky lg:top-24" aria-hidden>{scene}</div>
                <dl className="divide-y">
                  {FEATURE_CATALOG.filter((f) => f.group === group).map((f) => (
                    <div key={f.key} className="py-4 first:pt-0">
                      <dt className="flex items-baseline justify-between gap-4 font-medium">{f.label}<span className="shrink-0 text-sm font-normal text-primary">{PLAN_TIER_LABELS[f.tier]}</span></dt>
                      <dd className="mt-1 text-muted-foreground">{f.description}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </section>
          ))}
        </div>
        <LastCall />
      </main>
      <MarketingFooter />
    </>
  );
}
