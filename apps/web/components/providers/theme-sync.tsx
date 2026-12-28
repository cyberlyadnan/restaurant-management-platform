"use client";

import { DEFAULT_UI_THEME, type UiTheme } from "@nodedr-restaurant/types";
import { useQuery } from "@tanstack/react-query";
import { useTheme } from "next-themes";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api";
import { buildThemeCss } from "@/lib/theme-engine";

interface ServerThemeContextValue {
  activeTheme: UiTheme;
  setOverrideTheme: (theme: UiTheme | null) => void;
  setPreviewTheme: (theme: UiTheme | null) => void;
}

const ServerThemeContext = createContext<ServerThemeContextValue>({
  activeTheme: DEFAULT_UI_THEME,
  setOverrideTheme: () => {},
  setPreviewTheme: () => {},
});

export function useServerTheme() {
  return useContext(ServerThemeContext);
}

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

  const isStorefront = pathname?.startsWith("/site/") ?? false;
  const serverTheme = overrideTheme ?? publicData?.theme ?? DEFAULT_UI_THEME;
  const activeTheme = previewTheme ?? serverTheme;

  const lastModeRef = useRef<string | null>(null);
  useEffect(() => {
    if (isStorefront) return;
    const key = `${previewTheme ? "p" : "s"}:${activeTheme.mode}`;
    if (lastModeRef.current !== key) {
      lastModeRef.current = key;
      setTheme(activeTheme.mode);
    }
  }, [activeTheme.mode, previewTheme, isStorefront, setTheme]);

  const css = useMemo(() => (isStorefront ? "" : buildThemeCss(activeTheme)), [activeTheme, isStorefront]);

  const value = useMemo(
    () => ({ activeTheme, setOverrideTheme, setPreviewTheme }),
    [activeTheme],
  );

  return (
    <ServerThemeContext.Provider value={value}>
      {css && <style id="restropulse-server-theme">{css}</style>}
      {children}
    </ServerThemeContext.Provider>
  );
}
