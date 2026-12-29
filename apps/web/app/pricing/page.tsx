import type { Metadata } from "next";
import { LastCall, Questions } from "@/components/marketing/closing";
import { MarketingFooter } from "@/components/marketing/marketing-footer";
import { MarketingNav } from "@/components/marketing/marketing-nav";
import { PageTop } from "@/components/marketing/page-top";
import { PlanColumns } from "@/components/marketing/plan-columns";
import { PlanCompare } from "@/components/marketing/plan-compare";

export const metadata: Metadata = { title: "Pricing", description: "Four plans for one counter or twenty outlets. Try any of them free." };

export default function PricingPage() {
  return (
    <>
      <MarketingNav />
      <main>
        <PageTop photo="places/dining-room" title="Pay for the restaurant you run today" text="Start with billing and the kitchen. Move up when you want stock, guests, forecasts or more outlets." />
        <div className="mx-auto max-w-6xl px-5 pt-12 pb-20 sm:px-8 lg:pb-28">
          <PlanColumns />
          <h2 className="mt-24 mb-8 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">Every feature, side by side</h2>
          <PlanCompare />
        </div>
        <Questions />
        <LastCall />
      </main>
      <MarketingFooter />
    </>
  );
}
