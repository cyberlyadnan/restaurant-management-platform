import { z } from "zod";

export const THEME_MODES = ["light", "dark", "system"] as const;
export type ThemeMode = (typeof THEME_MODES)[number];

export const SIDEBAR_STYLES = ["deep", "vibrant"] as const;
export type SidebarStyle = (typeof SIDEBAR_STYLES)[number];

export const THEME_COLOR_PRESETS = [
  "evergreen",
  "black",
  "red",
  "blue",
  "indigo",
  "amber",
  "rose",
  "teal",
  "custom",
] as const;
export type ThemeColorPreset = (typeof THEME_COLOR_PRESETS)[number];

export const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "Enter a valid 6-digit hex color (e.g. #dc2626)");

export const uiThemeSchema = z.object({
  mode: z.enum(THEME_MODES).default("light"),
  color: z.enum(THEME_COLOR_PRESETS).default("evergreen"),
  customColor: hexColorSchema.nullable().optional(),
  sidebarStyle: z.enum(SIDEBAR_STYLES).default("deep"),
});
export type UiTheme = z.infer<typeof uiThemeSchema>;

export const updateThemeSettingsSchema = z
  .object({
    themeMode: z.enum(THEME_MODES).optional(),
    themeColor: z.enum(THEME_COLOR_PRESETS).optional(),
    themeCustomColor: z.union([hexColorSchema, z.literal(""), z.null()]).optional(),
    themeSidebarStyle: z.enum(SIDEBAR_STYLES).optional(),
  })
  .transform((v) => ({
    ...v,
    themeCustomColor: v.themeCustomColor === "" ? null : v.themeCustomColor,
  }));
export type UpdateThemeSettingsDto = z.infer<typeof updateThemeSettingsSchema>;

export const DEFAULT_UI_THEME: UiTheme = {
  mode: "light",
  color: "evergreen",
  customColor: null,
  sidebarStyle: "deep",
};
