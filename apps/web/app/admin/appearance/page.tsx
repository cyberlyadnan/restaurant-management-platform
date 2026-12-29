"use client";

import { Async, PageHeader } from "@/components/kit/page";
import { ThemeCustomizer } from "@/components/kit/theme-customizer";
import { usePlatformTheme, useUpdatePlatformTheme } from "@/hooks/use-platform";

export default function AdminAppearancePage() {
  const query = usePlatformTheme();
  const save = useUpdatePlatformTheme();

  return (
    <>
      <PageHeader
        title="Appearance"
        description="The colours of this console, the sign-in pages and the public website."
      />
      <Async query={query}>
        {({ theme }) => (
          <ThemeCustomizer
            title="Platform look"
            description="Restaurants choose their own colours in their settings."
            initialTheme={theme}
            saving={save.isPending}
            onSave={(dto) => save.mutate(dto)}
          />
        )}
      </Async>
    </>
  );
}
