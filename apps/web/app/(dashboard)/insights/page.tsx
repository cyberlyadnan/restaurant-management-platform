"use client";

import { useState } from "react";
import { FeatureGate } from "@/components/kit/feature-gate";
import { PageHeader } from "@/components/kit/page";
import { Forecast } from "@/components/insights/forecast";
import { LeakGuard } from "@/components/insights/leak-guard";
import { MenuProfit } from "@/components/insights/menu-profit";
import { Trends } from "@/components/insights/trends";
import { RangePicker, useDateRange } from "@/components/kit/range";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function InsightsPage() {
  const range = useDateRange("month");
  const [tab, setTab] = useState("trends");
  return (
    <>
      <PageHeader title="Insights" description="What your own sales say you should do next.">
        {tab !== "forecast" && <RangePicker state={range} />}
      </PageHeader>
      <Tabs value={tab} onValueChange={(value) => setTab(String(value))}>
        <TabsList className="mb-5 max-w-full overflow-x-auto">
          <TabsTrigger value="trends">Trends</TabsTrigger>
          <TabsTrigger value="menu">Menu profit</TabsTrigger>
          <TabsTrigger value="forecast">Next 7 days</TabsTrigger>
          <TabsTrigger value="leaks">Leak Guard</TabsTrigger>
        </TabsList>
        <TabsContent value="trends"><FeatureGate feature="analytics"><Trends range={range.range} /></FeatureGate></TabsContent>
        <TabsContent value="menu"><FeatureGate feature="menu_engineering"><MenuProfit range={range.range} /></FeatureGate></TabsContent>
        <TabsContent value="forecast"><FeatureGate feature="forecast"><Forecast /></FeatureGate></TabsContent>
        <TabsContent value="leaks"><FeatureGate feature="leak_guard"><LeakGuard range={range.range} /></FeatureGate></TabsContent>
      </Tabs>
    </>
  );
}
