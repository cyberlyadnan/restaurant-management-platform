import type { SidebarStyle, ThemeColorPreset, UiTheme } from "@nodedr-restaurant/types";

// One brand colour in, two complete themes out. Every surface, line and text
// colour is worked out here for light and for dark, so the two can never mix.

export const THEME_PRESETS: { key: Exclude<ThemeColorPreset, "custom">; label: string; brand: string }[] = [
  { key: "evergreen", label: "Evergreen", brand: "#0b7a56" },
  { key: "teal", label: "Lagoon", brand: "#0f766e" },
  { key: "blue", label: "Royal blue", brand: "#2456d6" },
  { key: "indigo", label: "Indigo", brand: "#4f46e5" },
  { key: "rose", label: "Wine", brand: "#a3123f" },
  { key: "red", label: "Chilli", brand: "#cf2626" },
  { key: "amber", label: "Saffron", brand: "#b45309" },
  { key: "black", label: "Graphite", brand: "#27303d" },
];

type Lch = [l: number, c: number, h: number];
const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toGamma = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const channels = (hex: string) => [1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255));

function toLch(hex: string): Lch {
  const [r, g, b] = channels(hex);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(a, bb), (Math.atan2(bb, a) * 180) / Math.PI];
}

/** Chroma gives way until the colour fits the screen, so hue and lightness hold. */
function toHex(L: number, C: number, H: number): string {
  for (let c = C; ; c = c > 0.004 ? c * 0.94 : 0) {
    const a = c * Math.cos((H * Math.PI) / 180);
    const b = c * Math.sin((H * Math.PI) / 180);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const rgb = [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ];
    if (c === 0 || rgb.every((v) => v > -0.0005 && v < 1.0005)) {
      return `#${rgb.map((v) => Math.round(toGamma(Math.min(1, Math.max(0, v))) * 255).toString(16).padStart(2, "0")).join("")}`;
    }
  }
}

const luminance = (hex: string) => channels(hex).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

export const isHex = (value: string | null | undefined): value is string => /^#[0-9a-fA-F]{6}$/.test(value ?? "");

export function brandOf(theme?: Partial<UiTheme> | null): string {
  if (theme?.color === "custom" && isHex(theme.customColor)) return theme.customColor.toLowerCase();
  return (THEME_PRESETS.find((p) => p.key === theme?.color) ?? THEME_PRESETS[0]).brand;
}

export type ThemeTokens = Record<string, string>;

export function themeTokens(theme: Partial<UiTheme> | null | undefined, mode: "light" | "dark"): ThemeTokens {
  const brand = brandOf(theme);
  const [bl, bc, h] = toLch(brand);
  const grey = bc < 0.045;
  const dark = mode === "dark";
  const tint = Math.min(1, bc / 0.1);
  const soft = (l: number, c: number) => toHex(l, c * tint, h);

  // The brand itself, moved only as far as its label needs to stay readable.
  let l = dark ? (grey ? 0.93 : 0.745) : Math.min(bl, 0.58);
  if (!dark) while (contrast(toHex(l, bc, h), "#ffffff") < 5.1) l -= 0.01;
  const primary = dark ? toHex(l, grey ? 0.01 : Math.min(Math.max(bc, 0.11), 0.15), h) : toHex(l, bc, h);

  // One flat colour from top to bottom.
  const bold = theme?.sidebarStyle === "vibrant";
  const side: Lch = bold
    ? [Math.min(0.41, Math.max(0.35, bl - 0.05)) - (dark ? 0.05 : 0), Math.min(bc, 0.15), h]
    : [dark ? 0.205 : 0.275, Math.min(bc * 0.45, 0.052) * (dark ? 0.6 : 1), h];
  const sidebar = toHex(...side);
  const warm = h > 0 && h < 100 && !grey;
  const spark = warm ? "#ffd08a" : "#f5b544";

  const shared: ThemeTokens = {
    primary,
    ring: primary,
    "chart-1": primary,
    sidebar,
    "sidebar-foreground": toHex(bold ? 0.94 : 0.86, Math.min(bc, 0.018), h),
    "sidebar-accent": toHex(side[0] + (bold ? 0.075 : 0.07), side[1] * 1.15, h),
    "sidebar-accent-foreground": "#ffffff",
    "sidebar-primary": spark,
    "sidebar-primary-foreground": "#241703",
    "sidebar-border": toHex(side[0] + 0.06, side[1], h),
    "sidebar-ring": spark,
    hero: toHex(grey ? 0.32 : dark ? 0.31 : 0.37, grey ? bc : Math.min(bc * 0.75, 0.1), h),
    "hero-line": toHex(dark ? 0.38 : 0.45, grey ? bc : Math.min(bc * 0.75, 0.1), h),
  };

  return dark
    ? {
        ...shared,
        background: soft(0.165, 0.009),
        foreground: soft(0.955, 0.006),
        card: soft(0.213, 0.012),
        popover: soft(0.243, 0.013),
        "primary-foreground": toHex(0.2, Math.min(bc, 0.04), h),
        secondary: soft(0.285, 0.015),
        muted: soft(0.258, 0.013),
        "muted-foreground": soft(0.735, 0.014),
        accent: soft(0.31, 0.045),
        "accent-foreground": soft(0.89, 0.07),
        border: soft(0.302, 0.014),
        input: soft(0.375, 0.016),
        "chart-track": soft(0.285, 0.013),
        "chart-muted": soft(0.5, 0.014),
      }
    : {
        ...shared,
        background: soft(0.968, 0.01),
        foreground: soft(0.225, 0.02),
        card: "#ffffff",
        popover: "#ffffff",
        "primary-foreground": "#ffffff",
        secondary: soft(0.945, 0.014),
        muted: soft(0.955, 0.011),
        "muted-foreground": soft(0.485, 0.02),
        accent: soft(0.948, 0.034),
        "accent-foreground": toHex(0.38, Math.min(bc, 0.1), h),
        border: soft(0.912, 0.013),
        input: soft(0.862, 0.016),
        "chart-track": soft(0.93, 0.014),
        "chart-muted": soft(0.74, 0.018),
      };
}

/** `:root.dark` outranks `:root`, so a dark page can never pick up light surfaces. */
export function buildThemeCss(theme?: Partial<UiTheme> | null): string {
  const block = (mode: "light" | "dark") => {
    const t = themeTokens(theme, mode);
    const all = { ...t, "card-foreground": t.foreground, "popover-foreground": t.foreground, "secondary-foreground": t.foreground };
    return Object.entries(all).map(([name, value]) => `--${name}: ${value}`).join("; ");
  };
  return `:root { ${block("light")}; }\n:root.dark { ${block("dark")}; }`;
}
