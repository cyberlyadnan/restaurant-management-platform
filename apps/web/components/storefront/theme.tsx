import type { SiteTheme } from "@nodedr-restaurant/types";

interface Colours { name: string; ink: string; onInk: string; accent: string; primary: string; tint: string; tintText: string; paper: string; line: string }

// White on every `primary` and `onInk` on every `ink` clears 4.5:1.
export const THEMES: Record<SiteTheme, Colours> = {
  evergreen: { name: "Evergreen", ink: "#0c1613", onInk: "#b9c8c0", accent: "#f2a93b", primary: "#0b7a56", tint: "#e2f2e9", tintText: "#0a5a41", paper: "#f5f7f4", line: "#dde4de" },
  terracotta: { name: "Terracotta", ink: "#2c1510", onInk: "#e0c5bb", accent: "#f0b48a", primary: "#a93f24", tint: "#fae7e0", tintText: "#85301a", paper: "#fbf6f3", line: "#ecdcd5" },
  midnight: { name: "Midnight", ink: "#10142e", onInk: "#bdc4e2", accent: "#9fb4ff", primary: "#3449b8", tint: "#e6eafb", tintText: "#28398f", paper: "#f6f7fb", line: "#dde1ee" },
  saffron: { name: "Saffron", ink: "#2a1a06", onInk: "#e2ceb0", accent: "#ffc24b", primary: "#9a5300", tint: "#fdefd5", tintText: "#7a4200", paper: "#fdf9f1", line: "#ece1cb" },
};

const vars = (t: Colours): Record<string, string> => ({
  "--background": t.paper, "--foreground": "#191b1a", "--card": "#ffffff", "--card-foreground": "#191b1a", "--popover": "#ffffff", "--popover-foreground": "#191b1a",
  "--primary": t.primary, "--primary-foreground": "#ffffff", "--secondary": t.tint, "--secondary-foreground": t.tintText, "--accent": t.tint, "--accent-foreground": t.tintText,
  "--muted": `color-mix(in oklab, ${t.line} 45%, ${t.paper})`, "--muted-foreground": "#5d625f", "--border": t.line, "--input": t.line, "--ring": t.primary, "--success": "#0b7a56", "--warning": "#a8620a", "--destructive": "#c4352b",
  "--sidebar": t.ink, "--sidebar-foreground": t.onInk, "--sidebar-primary": t.accent, "--sidebar-border": `color-mix(in oklab, ${t.ink} 82%, white)`,
});

export const themeOf = (theme: string): Colours => THEMES[theme as SiteTheme] ?? THEMES.evergreen;

/** For a preview inside the dashboard. */
export const themeStyle = (theme: string) => vars(themeOf(theme)) as React.CSSProperties;

/** For a whole page: also reaches dialogs, which are drawn outside the page's own element. */
export function PageTheme({ theme }: { theme: string }) {
  const css = Object.entries(vars(themeOf(theme))).map(([k, v]) => `${k}:${v}`).join(";");
  return <style>{`:root,.dark{${css};color-scheme:light}`}</style>;
}
