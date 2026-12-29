import type { SidebarStyle, ThemeColorPreset, UiTheme } from "@nodedr-restaurant/types";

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
  deepSidebar: string;
  deepSidebarEnd: string;
  deepSidebarFg: string;
  deepSidebarAccent: string;
  deepSidebarPrimary: string;
  deepSidebarPrimaryFg: string;
  deepSidebarBorder: string;
  vibrantSidebar: string;
  vibrantSidebarEnd: string;
  vibrantSidebarFg: string;
  vibrantSidebarAccent: string;
  vibrantSidebarPrimary: string;
  vibrantSidebarPrimaryFg: string;
  vibrantSidebarBorder: string;
}

export const THEME_PRESETS: ThemePresetMeta[] = [
  {
    key: "evergreen",
    label: "Evergreen",
    swatch: "#0b7a56",
    lightPrimary: "#0b7a56",
    lightPrimaryFg: "#ffffff",
    lightAccent: "#e4f4ec",
    lightAccentFg: "#08573d",
    darkPrimary: "#2bb583",
    darkPrimaryFg: "#04150e",
    darkAccent: "#14352a",
    darkAccentFg: "#7fdcb6",
    deepSidebar: "#0d241c",
    deepSidebarEnd: "#081611",
    deepSidebarFg: "#b8cdc4",
    deepSidebarAccent: "#183a2d",
    deepSidebarPrimary: "#f2a93b",
    deepSidebarPrimaryFg: "#1c1203",
    deepSidebarBorder: "#1d3a2f",
    vibrantSidebar: "#0b6b4b",
    vibrantSidebarEnd: "#074c35",
    vibrantSidebarFg: "#dbf5ea",
    vibrantSidebarAccent: "#13825c",
    vibrantSidebarPrimary: "#fde047",
    vibrantSidebarPrimaryFg: "#1c1502",
    vibrantSidebarBorder: "#1a8863",
  },
  {
    key: "black",
    label: "Black",
    swatch: "#111827",
    lightPrimary: "#111827",
    lightPrimaryFg: "#ffffff",
    lightAccent: "#e8edf3",
    lightAccentFg: "#0f172a",
    darkPrimary: "#f4f4f5",
    darkPrimaryFg: "#09090b",
    darkAccent: "#27272a",
    darkAccentFg: "#f4f4f5",
    deepSidebar: "#14161b",
    deepSidebarEnd: "#0a0b0e",
    deepSidebarFg: "#b4bac6",
    deepSidebarAccent: "#242731",
    deepSidebarPrimary: "#f8fafc",
    deepSidebarPrimaryFg: "#09090b",
    deepSidebarBorder: "#292d38",
    vibrantSidebar: "#1c1c20",
    vibrantSidebarEnd: "#09090b",
    vibrantSidebarFg: "#d4d4d8",
    vibrantSidebarAccent: "#2b2b33",
    vibrantSidebarPrimary: "#f4f4f5",
    vibrantSidebarPrimaryFg: "#09090b",
    vibrantSidebarBorder: "#32323b",
  },
  {
    key: "red",
    label: "Red",
    swatch: "#dc2626",
    lightPrimary: "#dc2626",
    lightPrimaryFg: "#ffffff",
    lightAccent: "#fee2e2",
    lightAccentFg: "#991b1b",
    darkPrimary: "#f87171",
    darkPrimaryFg: "#2a0707",
    darkAccent: "#3b1315",
    darkAccentFg: "#fca5a5",
    deepSidebar: "#250c10",
    deepSidebarEnd: "#150608",
    deepSidebarFg: "#e6c3c8",
    deepSidebarAccent: "#3e151c",
    deepSidebarPrimary: "#fb7185",
    deepSidebarPrimaryFg: "#240409",
    deepSidebarBorder: "#4a1b23",
    vibrantSidebar: "#991b1b",
    vibrantSidebarEnd: "#6f1111",
    vibrantSidebarFg: "#fee2e2",
    vibrantSidebarAccent: "#b91c1c",
    vibrantSidebarPrimary: "#fde047",
    vibrantSidebarPrimaryFg: "#1f1402",
    vibrantSidebarBorder: "#b82c2c",
  },
  {
    key: "blue",
    label: "Royal Blue",
    swatch: "#2563eb",
    lightPrimary: "#2563eb",
    lightPrimaryFg: "#ffffff",
    lightAccent: "#dbeafe",
    lightAccentFg: "#1e40af",
    darkPrimary: "#60a5fa",
    darkPrimaryFg: "#081833",
    darkAccent: "#172554",
    darkAccentFg: "#93c5fd",
    deepSidebar: "#0e1a33",
    deepSidebarEnd: "#081021",
    deepSidebarFg: "#bed1eb",
    deepSidebarAccent: "#192d55",
    deepSidebarPrimary: "#60a5fa",
    deepSidebarPrimaryFg: "#071630",
    deepSidebarBorder: "#203864",
    vibrantSidebar: "#1d4ed8",
    vibrantSidebarEnd: "#1e3a8a",
    vibrantSidebarFg: "#dbeafe",
    vibrantSidebarAccent: "#2563eb",
    vibrantSidebarPrimary: "#fde047",
    vibrantSidebarPrimaryFg: "#1c1402",
    vibrantSidebarBorder: "#3b6ff0",
  },
  {
    key: "indigo",
    label: "Indigo",
    swatch: "#4f46e5",
    lightPrimary: "#4f46e5",
    lightPrimaryFg: "#ffffff",
    lightAccent: "#e0e7ff",
    lightAccentFg: "#3730a3",
    darkPrimary: "#818cf8",
    darkPrimaryFg: "#110f33",
    darkAccent: "#1e1b4b",
    darkAccentFg: "#a5b4fc",
    deepSidebar: "#151230",
    deepSidebarEnd: "#0b0a1e",
    deepSidebarFg: "#cac6ec",
    deepSidebarAccent: "#252052",
    deepSidebarPrimary: "#a5b4fc",
    deepSidebarPrimaryFg: "#110f33",
    deepSidebarBorder: "#2d2861",
    vibrantSidebar: "#4338ca",
    vibrantSidebarEnd: "#312e81",
    vibrantSidebarFg: "#e0e7ff",
    vibrantSidebarAccent: "#4f46e5",
    vibrantSidebarPrimary: "#fde047",
    vibrantSidebarPrimaryFg: "#1c1402",
    vibrantSidebarBorder: "#5d55ea",
  },
  {
    key: "amber",
    label: "Amber",
    swatch: "#d97706",
    lightPrimary: "#b45309",
    lightPrimaryFg: "#ffffff",
    lightAccent: "#fef3c7",
    lightAccentFg: "#92400e",
    darkPrimary: "#fbbf24",
    darkPrimaryFg: "#261502",
    darkAccent: "#3b2307",
    darkAccentFg: "#fcd34d",
    deepSidebar: "#221507",
    deepSidebarEnd: "#140c03",
    deepSidebarFg: "#e5cfb3",
    deepSidebarAccent: "#3a250c",
    deepSidebarPrimary: "#fbbf24",
    deepSidebarPrimaryFg: "#261502",
    deepSidebarBorder: "#472e11",
    vibrantSidebar: "#92400e",
    vibrantSidebarEnd: "#71300b",
    vibrantSidebarFg: "#fef3c7",
    vibrantSidebarAccent: "#b45309",
    vibrantSidebarPrimary: "#fde68a",
    vibrantSidebarPrimaryFg: "#261502",
    vibrantSidebarBorder: "#c46212",
  },
  {
    key: "rose",
    label: "Wine Rose",
    swatch: "#9f1239",
    lightPrimary: "#9f1239",
    lightPrimaryFg: "#ffffff",
    lightAccent: "#ffe4e6",
    lightAccentFg: "#881337",
    darkPrimary: "#fb7185",
    darkPrimaryFg: "#28050d",
    darkAccent: "#3b101b",
    darkAccentFg: "#fda4af",
    deepSidebar: "#250b15",
    deepSidebarEnd: "#15050b",
    deepSidebarFg: "#e8c2d0",
    deepSidebarAccent: "#3f1324",
    deepSidebarPrimary: "#fb7185",
    deepSidebarPrimaryFg: "#28050d",
    deepSidebarBorder: "#4c192d",
    vibrantSidebar: "#9f1239",
    vibrantSidebarEnd: "#780e2b",
    vibrantSidebarFg: "#ffe4e6",
    vibrantSidebarAccent: "#be123c",
    vibrantSidebarPrimary: "#fde047",
    vibrantSidebarPrimaryFg: "#211502",
    vibrantSidebarBorder: "#ce254e",
  },
  {
    key: "teal",
    label: "Teal",
    swatch: "#0f766e",
    lightPrimary: "#0f766e",
    lightPrimaryFg: "#ffffff",
    lightAccent: "#ccfbf1",
    lightAccentFg: "#115e59",
    darkPrimary: "#2dd4bf",
    darkPrimaryFg: "#042421",
    darkAccent: "#113633",
    darkAccentFg: "#5eead4",
    deepSidebar: "#0a2021",
    deepSidebarEnd: "#051314",
    deepSidebarFg: "#b5d6d6",
    deepSidebarAccent: "#13393b",
    deepSidebarPrimary: "#2dd4bf",
    deepSidebarPrimaryFg: "#042421",
    deepSidebarBorder: "#184649",
    vibrantSidebar: "#0f766e",
    vibrantSidebarEnd: "#115e59",
    vibrantSidebarFg: "#ccfbf1",
    vibrantSidebarAccent: "#0d9488",
    vibrantSidebarPrimary: "#fde047",
    vibrantSidebarPrimaryFg: "#1b1402",
    vibrantSidebarBorder: "#1ea397",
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
  const lightAccent = mixHex(validHex, "#ffffff", 0.88);
  const lightAccentFg = l > 35 ? hslToHex(h, Math.min(s, 85), 25) : validHex;

  const darkPrimary =
    s < 8 && l < 25
      ? "#f4f4f5"
      : l < 58
        ? hslToHex(h, Math.min(92, Math.max(s, 65)), 65)
        : validHex;
  const darkPrimaryFg = relativeLuminance(darkPrimary) > 0.42 ? "#09090b" : "#ffffff";
  const darkAccent = mixHex(darkPrimary, "#121215", 0.8);
  const darkAccentFg = mixHex(darkPrimary, "#ffffff", 0.35);

  const deepSat = s < 10 ? s : Math.min(55, Math.max(32, s));
  const deepSidebar = hslToHex(h, deepSat, 11);
  const deepSidebarEnd = hslToHex(h, deepSat, 6.5);
  const deepSidebarFg = mixHex("#ffffff", darkPrimary, 0.25);
  const deepSidebarAccent = hslToHex(h, deepSat, 18);
  const deepSidebarBorder = hslToHex(h, deepSat, 22);

  const vibrantBase =
    l > 42 ? hslToHex(h, Math.min(82, Math.max(s, 45)), 34) : validHex;
  const vibrantSidebar = vibrantBase;
  const vibrantSidebarEnd = mixHex(vibrantBase, "#000000", 0.26);
  const vibrantSidebarFg = mixHex("#ffffff", vibrantBase, 0.14);
  const vibrantSidebarAccent = mixHex(vibrantBase, "#ffffff", 0.14);
  const vibrantSidebarBorder = mixHex(vibrantBase, "#ffffff", 0.22);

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
    deepSidebar,
    deepSidebarEnd,
    deepSidebarFg,
    deepSidebarAccent,
    deepSidebarPrimary: darkPrimary,
    deepSidebarPrimaryFg: darkPrimaryFg,
    deepSidebarBorder,
    vibrantSidebar,
    vibrantSidebarEnd,
    vibrantSidebarFg,
    vibrantSidebarAccent,
    vibrantSidebarPrimary: "#fde047",
    vibrantSidebarPrimaryFg: "#1c1402",
    vibrantSidebarBorder,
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

export function resolveSidebarTokens(p: ThemePresetMeta, style: SidebarStyle = "deep") {
  if (style === "vibrant") {
    return {
      sidebar: p.vibrantSidebar,
      sidebarDeep: p.vibrantSidebarEnd,
      sidebarFg: p.vibrantSidebarFg,
      sidebarAccent: p.vibrantSidebarAccent,
      sidebarAccentFg: "#ffffff",
      sidebarPrimary: p.vibrantSidebarPrimary,
      sidebarPrimaryFg: p.vibrantSidebarPrimaryFg,
      sidebarBorder: p.vibrantSidebarBorder,
      sidebarRing: p.vibrantSidebarPrimary,
    };
  }
  return {
    sidebar: p.deepSidebar,
    sidebarDeep: p.deepSidebarEnd,
    sidebarFg: p.deepSidebarFg,
    sidebarAccent: p.deepSidebarAccent,
    sidebarAccentFg: "#ffffff",
    sidebarPrimary: p.deepSidebarPrimary,
    sidebarPrimaryFg: p.deepSidebarPrimaryFg,
    sidebarBorder: p.deepSidebarBorder,
    sidebarRing: p.deepSidebarPrimary,
  };
}

export function buildThemeCss(theme?: Partial<UiTheme> | null): string {
  const p = resolvePalette(theme);
  const s = resolveSidebarTokens(p, theme?.sidebarStyle ?? "deep");
  const lightCanvas = mixHex("#eef2f6", p.lightPrimary, 0.035);
  const lightBorder = mixHex("#dce3ec", p.lightPrimary, 0.07);
  const lightMuted = mixHex("#e5ebf2", p.lightPrimary, 0.05);

  const lightVars = [
    `--background: ${lightCanvas}`,
    `--border: ${lightBorder}`,
    `--input: ${mixHex(lightBorder, "#94a3b8", 0.2)}`,
    `--muted: ${lightMuted}`,
    `--secondary: ${lightMuted}`,
    `--primary: ${p.lightPrimary}`,
    `--primary-foreground: ${p.lightPrimaryFg}`,
    `--accent: ${p.lightAccent}`,
    `--accent-foreground: ${p.lightAccentFg}`,
    `--ring: ${p.lightPrimary}`,
    `--sidebar: ${s.sidebar}`,
    `--sidebar-deep: ${s.sidebarDeep}`,
    `--sidebar-foreground: ${s.sidebarFg}`,
    `--sidebar-primary: ${s.sidebarPrimary}`,
    `--sidebar-primary-foreground: ${s.sidebarPrimaryFg}`,
    `--sidebar-accent: ${s.sidebarAccent}`,
    `--sidebar-accent-foreground: ${s.sidebarAccentFg}`,
    `--sidebar-border: ${s.sidebarBorder}`,
    `--sidebar-ring: ${s.sidebarRing}`,
    `--chart-1: ${p.lightPrimary}`,
  ].join("; ");

  const darkVars = [
    `--primary: ${p.darkPrimary}`,
    `--primary-foreground: ${p.darkPrimaryFg}`,
    `--accent: ${p.darkAccent}`,
    `--accent-foreground: ${p.darkAccentFg}`,
    `--ring: ${p.darkPrimary}`,
    `--sidebar: ${s.sidebar}`,
    `--sidebar-deep: ${s.sidebarDeep}`,
    `--sidebar-foreground: ${s.sidebarFg}`,
    `--sidebar-primary: ${s.sidebarPrimary}`,
    `--sidebar-primary-foreground: ${s.sidebarPrimaryFg}`,
    `--sidebar-accent: ${s.sidebarAccent}`,
    `--sidebar-accent-foreground: ${s.sidebarAccentFg}`,
    `--sidebar-border: ${s.sidebarBorder}`,
    `--sidebar-ring: ${s.sidebarRing}`,
    `--chart-1: ${p.darkPrimary}`,
  ].join("; ");

  return `:root { ${lightVars}; }\n.dark { ${darkVars}; }`;
}
