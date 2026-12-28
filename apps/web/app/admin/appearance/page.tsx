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
        description="Server-wide default theme mode and brand color for the admin console and sign-in pages."
      />
      <Async query={query}>
        {({ theme }) => (
          <div className="grid gap-5">
            <ThemeCustomizer
              title="Platform theme"
              description="Saved on the server. Applies across the super admin panel, sign-in, and registration screens."
              initialTheme={theme}
              saving={save.isPending}
              onSave={(dto) => save.mutate(dto)}
            />
          </div>
        )}
      </Async>
    </>
  );
}
