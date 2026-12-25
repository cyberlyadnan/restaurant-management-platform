import { FeatureGate } from "@/components/kit/feature-gate";
import { PageHeader } from "@/components/kit/page";
import { SectionTabs } from "@/components/layout/section-tabs";
import { STOCK_TABS } from "@/editions/nav";

export default function StockLayout({ children }: { children: React.ReactNode }) {
  return (
    <FeatureGate feature="inventory">
      <PageHeader title="Stock" description="Ingredients, suppliers and what gets thrown away. Recipes take stock down with every sale." />
      <SectionTabs tabs={STOCK_TABS} label="Stock" />
      {children}
    </FeatureGate>
  );
}
