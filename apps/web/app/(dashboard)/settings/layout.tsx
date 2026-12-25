import { PageHeader } from "@/components/kit/page";
import { SectionTabs } from "@/components/layout/section-tabs";
import { SETTINGS_TABS } from "@/editions/nav";

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PageHeader title="Settings" />
      <SectionTabs tabs={SETTINGS_TABS} label="Settings" />
      {children}
    </>
  );
}
