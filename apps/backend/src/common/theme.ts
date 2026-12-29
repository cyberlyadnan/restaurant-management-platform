import {
  DEFAULT_UI_THEME,
  SIDEBAR_STYLES,
  THEME_COLOR_PRESETS,
  THEME_MODES,
  type SidebarStyle,
  type ThemeColorPreset,
  type ThemeMode,
  type UiTheme,
} from '@nodedr-restaurant/types';

export interface ThemeColumns {
  themeMode?: string | null;
  themeColor?: string | null;
  themeCustomColor?: string | null;
  themeSidebarStyle?: string | null;
}

export function toUiTheme(row?: ThemeColumns | null): UiTheme {
  if (!row) return DEFAULT_UI_THEME;
  const mode = THEME_MODES.includes(row.themeMode as ThemeMode)
    ? (row.themeMode as ThemeMode)
    : DEFAULT_UI_THEME.mode;
  const color = THEME_COLOR_PRESETS.includes(row.themeColor as ThemeColorPreset)
    ? (row.themeColor as ThemeColorPreset)
    : DEFAULT_UI_THEME.color;
  const customColor =
    row.themeCustomColor && /^#[0-9a-fA-F]{6}$/.test(row.themeCustomColor)
      ? row.themeCustomColor.toLowerCase()
      : null;
  const sidebarStyle = SIDEBAR_STYLES.includes(row.themeSidebarStyle as SidebarStyle)
    ? (row.themeSidebarStyle as SidebarStyle)
    : DEFAULT_UI_THEME.sidebarStyle;
  return { mode, color, customColor, sidebarStyle };
}
