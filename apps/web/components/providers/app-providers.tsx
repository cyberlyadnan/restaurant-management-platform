"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Toaster } from "@/components/ui/sonner";
import { isGuestPage, ThemeSyncProvider } from "./theme-sync";

export function AppProviders({ children }: { children: React.ReactNode }) {
  const guest = isGuestPage(usePathname());
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 10_000, retry: 1 },
        },
      }),
  );

  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange forcedTheme={guest ? "light" : undefined}>
      <QueryClientProvider client={queryClient}>
        <ThemeSyncProvider>{children}</ThemeSyncProvider>
        <Toaster position="top-center" richColors />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
