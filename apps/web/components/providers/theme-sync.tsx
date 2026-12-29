"use client";

import { DEFAULT_UI_THEME, type ThemeMode, type UiTheme } from "@nodedr-restaurant/types";
import { useQuery } from "@tanstack/react-query";
import { useTheme } from "next-themes";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { buildThemeCss } from "@/lib/theme-engine";

/** What this person picked on this device. It wins over the restaurant's default. */
const MODE_KEY = "restropulse_mode";

interface ServerThemeContextValue {
  activeTheme: UiTheme;
  setOverrideTheme: (theme: UiTheme | null) => void;
  setPreviewTheme: (theme: UiTheme | null) => void;
  /** Light or dark for this device; null goes back to the restaurant's default. */
  chooseMode: (mode: ThemeMode | null) => void;
}

const ServerThemeContext = createContext<ServerThemeContextValue>({
  activeTheme: DEFAULT_UI_THEME,
  setOverrideTheme: () => {},
  setPreviewTheme: () => {},
  chooseMode: () => {},
});

export function useServerTheme() {
  return useContext(ServerThemeContext);
}

/** Pages guests open: always light, and in the restaurant's own colours. */
export const isGuestPage = (pathname: string | null) => /^\/(order|site|track|bill|quote|kiosk)\//.test(pathname ?? "");
/** These two bring a complete set of colours of their own. */
const hasOwnColours = (pathname: string | null) => /^\/(site|track|kiosk)\//.test(pathname ?? "");

export function ThemeSyncProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { setTheme } = useTheme();
  const [overrideTheme, setOverrideTheme] = useState<UiTheme | null>(null);
  const [previewTheme, setPreviewTheme] = useState<UiTheme | null>(null);

  const { data: publicData } = useQuery({
    queryKey: ["public", "theme"],
    queryFn: () => api.get<{ theme: UiTheme }>("/public/theme"),
    staleTime: 60_000,
    retry: false,
  });

  const guest = isGuestPage(pathname);
  const serverTheme = overrideTheme ?? publicData?.theme;
  const activeTheme = previewTheme ?? serverTheme ?? DEFAULT_UI_THEME;
  const serverMode = serverTheme?.mode;
  const previewMode = previewTheme?.mode;

  useEffect(() => {
    if (guest) return;
    const mode = previewMode ?? localStorage.getItem(MODE_KEY) ?? serverMode;
    if (mode) setTheme(mode);
  }, [guest, previewMode, serverMode, setTheme]);

  const chooseMode = useCallback(
    (mode: ThemeMode | null) => {
      if (mode) localStorage.setItem(MODE_KEY, mode);
      else localStorage.removeItem(MODE_KEY);
      if (mode) setTheme(mode);
    },
    [setTheme],
  );

  const css = useMemo(() => (hasOwnColours(pathname) ? "" : buildThemeCss(activeTheme)), [activeTheme, pathname]);
  const value = useMemo(() => ({ activeTheme, setOverrideTheme, setPreviewTheme, chooseMode }), [activeTheme, chooseMode]);

  return (
    <ServerThemeContext.Provider value={value}>
      {css && <style id="restropulse-server-theme">{css}</style>}
      {children}
    </ServerThemeContext.Provider>
  );
}
