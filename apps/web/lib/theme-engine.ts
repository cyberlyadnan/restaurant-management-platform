import type { ThemeColorPreset, UiTheme } from "@nodedr-restaurant/types";

export interface ThemePresetMeta {
  key: Exclude<ThemeColorPreset, "custom">;
  label: string;
  swatch: string;
  lightPrimary: string;
  lightPrimaryFg: string;
  lightAccent: string;
  lightAccentFg: string;
  darkPrimary: string;
  darkPrimaryFg: string;
  darkAccent: string;
  darkAccentFg: string;
}

export const THEME_PRESETS: ThemePresetMeta[] = [
  {
    key: "evergreen",
    label: "Evergreen",
    swatch: "#0b7a56",
    lightPrimary: "#0b7a56",
    lightPrimaryFg: "#ffffff",
    lightAccent: "#e6f4ee",
    lightAccentFg: "#095c41",
    darkPrimary: "#2bb583",
    darkPrimaryFg: "#04150e",
    darkAccent: "#14352a",
    darkAccentFg: "#7fdcb6",
  },
  {
    key: "black",
    label: "Black",
    swatch: "#111827",
    lightPrimary: "#111827",
    lightPrimaryFg: "#ffffff",
    lightAccent: "#f1f5f9",
    lightAccentFg: "#0f172a",
    darkPrimary: "#f4f4f5",
    darkPrimaryFg: "#09090b",
    darkAccent: "#27272a",
    darkAccentFg: "#f4f4f5",
  },
  {
    key: "red",
    label: "Red",
    swatch: "#dc2626",
    lightPrimary: "#dc2626",
    lightPrimaryFg: "#ffffff",
    lightAccent: "#fef2f2",
    lightAccentFg: "#991b1b",
    darkPrimary: "#f87171",
    darkPrimaryFg: "#2a0707",
    darkAccent: "#3b1315",
    darkAccentFg: "#fca5a5",
  },
  {
    key: "blue",
    label: "Royal Blue",
    swatch: "#2563eb",
    lightPrimary: "#2563eb",
    lightPrimaryFg: "#ffffff",
    lightAccent: "#eff6ff",
    lightAccentFg: "#1e40af",
    darkPrimary: "#60a5fa",
    darkPrimaryFg: "#081833",
    darkAccent: "#172554",
    darkAccentFg: "#93c5fd",
  },
  {
    key: "indigo",
    label: "Indigo",
    swatch: "#4f46e5",
    lightPrimary: "#4f46e5",
    lightPrimaryFg: "#ffffff",
    lightAccent: "#eef2ff",
    lightAccentFg: "#3730a3",
    darkPrimary: "#818cf8",
    darkPrimaryFg: "#110f33",
    darkAccent: "#1e1b4b",
    darkAccentFg: "#a5b4fc",
  },
  {
    key: "amber",
    label: "Amber",
    swatch: "#d97706",
    lightPrimary: "#b45309",
    lightPrimaryFg: "#ffffff",
    lightAccent: "#fffbeb",
    lightAccentFg: "#92400e",
    darkPrimary: "#fbbf24",
    darkPrimaryFg: "#261502",
    darkAccent: "#3b2307",
    darkAccentFg: "#fcd34d",
  },
  {
    key: "rose",
    label: "Wine Rose",
    swatch: "#9f1239",
    lightPrimary: "#9f1239",
    lightPrimaryFg: "#ffffff",
    lightAccent: "#fff1f2",
    lightAccentFg: "#881337",
    darkPrimary: "#fb7185",
    darkPrimaryFg: "#28050d",
    darkAccent: "#3b101b",
    darkAccentFg: "#fda4af",
  },
  {
    key: "teal",
    label: "Teal",
    swatch: "#0f766e",
    lightPrimary: "#0f766e",
    lightPrimaryFg: "#ffffff",
    lightAccent: "#f0fdfa",
    lightAccentFg: "#115e59",
    darkPrimary: "#2dd4bf",
    darkPrimaryFg: "#042421",
    darkAccent: "#113633",
    darkAccentFg: "#5eead4",
  },
];

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function toHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, "0"))
      .join("")
  );
}

function mixHex(hexA: string, hexB: string, weightB: number): string {
  const [r1, g1, b1] = parseHex(hexA);
  const [r2, g2, b2] = parseHex(hexB);
  const w = Math.max(0, Math.min(1, weightB));
  return toHex(r1 * (1 - w) + r2 * w, g1 * (1 - w) + g2 * w, b1 * (1 - w) + b2 * w);
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHex(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }
  return [h * 360, s * 100, l * 100];
}

function hslToHex(h: number, s: number, l: number): string {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(100, s)) / 100;
  l = Math.max(0, Math.min(100, l)) / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return toHex(f(0) * 255, f(8) * 255, f(4) * 255);
}

function buildCustomPalette(rawHex: string): ThemePresetMeta {
  const validHex = /^#[0-9a-fA-F]{6}$/.test(rawHex) ? rawHex.toLowerCase() : "#0b7a56";
  const [r, g, b] = parseHex(validHex);
  const [h, s, l] = rgbToHsl(r, g, b);
  const lum = relativeLuminance(validHex);

  const lightPrimary = validHex;
  const lightPrimaryFg = lum > 0.42 ? "#111827" : "#ffffff";
  const lightAccent = mixHex(validHex, "#ffffff", 0.91);
  const lightAccentFg = l > 35 ? hslToHex(h, Math.min(s, 85), 26) : validHex;

  // For dark surfaces, keep primary bright enough to read cleanly against #121215
  const darkPrimary =
    s < 8 && l < 25
      ? "#f4f4f5"
      : l < 58
        ? hslToHex(h, Math.min(92, Math.max(s, 65)), 65)
        : validHex;
  const darkPrimaryFg = relativeLuminance(darkPrimary) > 0.42 ? "#09090b" : "#ffffff";
  const darkAccent = mixHex(darkPrimary, "#121215", 0.8);
  const darkAccentFg = mixHex(darkPrimary, "#ffffff", 0.35);

  return {
    key: "evergreen",
    label: "Custom",
    swatch: validHex,
    lightPrimary,
    lightPrimaryFg,
    lightAccent,
    lightAccentFg,
    darkPrimary,
    darkPrimaryFg,
    darkAccent,
    darkAccentFg,
  };
}

export function resolvePalette(theme?: Partial<UiTheme> | null): ThemePresetMeta {
  if (theme?.color === "custom" && theme.customColor) {
    return buildCustomPalette(theme.customColor);
  }
  const preset = THEME_PRESETS.find((p) => p.key === theme?.color);
  if (preset) return preset;
  if (theme?.customColor && /^#[0-9a-fA-F]{6}$/.test(theme.customColor)) {
    return buildCustomPalette(theme.customColor);
  }
  return THEME_PRESETS[0];
}

export function buildThemeCss(theme?: Partial<UiTheme> | null): string {
  const p = resolvePalette(theme);
  const lightSidebarPrimary =
    relativeLuminance(p.lightPrimary) > 0.5 ? p.lightAccentFg : p.lightPrimary;
  const lightVars = [
    `--primary: ${p.lightPrimary}`,
    `--primary-foreground: ${p.lightPrimaryFg}`,
    `--accent: ${p.lightAccent}`,
    `--accent-foreground: ${p.lightAccentFg}`,
    `--ring: ${p.lightPrimary}`,
    `--sidebar-primary: ${lightSidebarPrimary}`,
    `--sidebar-primary-foreground: ${p.lightPrimaryFg}`,
    `--sidebar-accent: ${p.lightAccent}`,
    `--sidebar-accent-foreground: ${p.lightAccentFg}`,
    `--sidebar-ring: ${lightSidebarPrimary}`,
    `--chart-1: ${lightSidebarPrimary}`,
  ].join("; ");

  const darkVars = [
    `--primary: ${p.darkPrimary}`,
    `--primary-foreground: ${p.darkPrimaryFg}`,
    `--accent: ${p.darkAccent}`,
    `--accent-foreground: ${p.darkAccentFg}`,
    `--ring: ${p.darkPrimary}`,
    `--sidebar-primary: ${p.darkPrimary}`,
    `--sidebar-primary-foreground: ${p.darkPrimaryFg}`,
    `--sidebar-accent: ${p.darkAccent}`,
    `--sidebar-accent-foreground: ${p.darkAccentFg}`,
    `--sidebar-ring: ${p.darkPrimary}`,
    `--chart-1: ${p.darkPrimary}`,
  ].join("; ");

  return `:root { ${lightVars}; }\n.dark { ${darkVars}; }`;
}
