"use client";

import {
  DEFAULT_UI_THEME,
  SIDEBAR_STYLES,
  THEME_MODES,
  type SidebarStyle,
  type ThemeColorPreset,
  type ThemeMode,
  type UiTheme,
  type UpdateThemeSettingsDto,
} from "@nodedr-restaurant/types";
import { Check, Monitor, Moon, Palette, RotateCcw, Sparkles, Sun } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Panel } from "@/components/kit/page";
import { useServerTheme } from "@/components/providers/theme-sync";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { THEME_PRESETS, resolvePalette, resolveSidebarTokens } from "@/lib/theme-engine";
import { cn } from "@/lib/utils";

const MODE_OPTIONS: { value: ThemeMode; label: string; description: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", description: "Clean canvas + colored sidebar", icon: Sun },
  { value: "dark", label: "Dark", description: "Low-glare dark workspace", icon: Moon },
  { value: "system", label: "System", description: "Match device appearance", icon: Monitor },
];

const SIDEBAR_OPTIONS: { value: SidebarStyle; label: string; description: string }[] = [
  { value: "deep", label: "Rich Tinted", description: "Deep slate tinted with your brand color" },
  { value: "vibrant", label: "Brand Solid", description: "Bold full-color sidebar in your theme" },
];

export function ThemeCustomizer({
  title = "Theme & appearance",
  description = "Saved on the server so every screen uses this look.",
  initialTheme,
  saving,
  livePreview = true,
  className,
  onSave,
}: {
  title?: string;
  description?: string;
  initialTheme?: Partial<UiTheme> | null;
  saving?: boolean;
  livePreview?: boolean;
  className?: string;
  onSave: (dto: UpdateThemeSettingsDto) => void;
}) {
  const initialMode = THEME_MODES.includes(initialTheme?.mode as ThemeMode)
    ? (initialTheme!.mode as ThemeMode)
    : DEFAULT_UI_THEME.mode;
  const initialColor = (initialTheme?.color as ThemeColorPreset) ?? DEFAULT_UI_THEME.color;
  const initialCustom = initialTheme?.customColor ?? null;
  const initialSidebar = SIDEBAR_STYLES.includes(initialTheme?.sidebarStyle as SidebarStyle)
    ? (initialTheme!.sidebarStyle as SidebarStyle)
    : DEFAULT_UI_THEME.sidebarStyle;
  const initialKey = `${initialMode}:${initialColor}:${initialCustom ?? ""}:${initialSidebar}`;

  return (
    <ThemeCustomizerForm
      key={initialKey}
      title={title}
      description={description}
      initialMode={initialMode}
      initialColor={initialColor}
      initialCustom={initialCustom}
      initialSidebar={initialSidebar}
      saving={saving}
      livePreview={livePreview}
      className={className}
      onSave={onSave}
    />
  );
}

function ThemeCustomizerForm({
  title,
  description,
  initialMode,
  initialColor,
  initialCustom,
  initialSidebar,
  saving,
  livePreview,
  className,
  onSave,
}: {
  title: string;
  description: string;
  initialMode: ThemeMode;
  initialColor: ThemeColorPreset;
  initialCustom: string | null;
  initialSidebar: SidebarStyle;
  saving?: boolean;
  livePreview: boolean;
  className?: string;
  onSave: (dto: UpdateThemeSettingsDto) => void;
}) {
  const { setPreviewTheme } = useServerTheme();

  const [mode, setMode] = useState<ThemeMode>(initialMode);
  const [color, setColor] = useState<ThemeColorPreset>(initialColor);
  const [customHex, setCustomHex] = useState<string>(initialCustom ?? "#dc2626");
  const [sidebarStyle, setSidebarStyle] = useState<SidebarStyle>(initialSidebar);

  const validCustomHex = /^#[0-9a-fA-F]{6}$/.test(customHex)
    ? customHex.toLowerCase()
    : null;

  const current = useMemo<UiTheme>(
    () => ({
      mode,
      color,
      customColor: color === "custom" ? validCustomHex : initialCustom,
      sidebarStyle,
    }),
    [mode, color, validCustomHex, initialCustom, sidebarStyle],
  );

  const dirty =
    current.mode !== initialMode ||
    current.color !== initialColor ||
    current.sidebarStyle !== initialSidebar ||
    (color === "custom" && current.customColor !== initialCustom);

  useEffect(() => {
    if (!livePreview) return;
    if (dirty) {
      setPreviewTheme(current);
    } else {
      setPreviewTheme(null);
    }
    return () => setPreviewTheme(null);
  }, [livePreview, dirty, current, setPreviewTheme]);

  const palette = resolvePalette(current);
  const sidebarTokens = resolveSidebarTokens(palette, sidebarStyle);
  const isDarkPreview = mode === "dark";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (color === "custom" && !validCustomHex) return;
    onSave({
      themeMode: mode,
      themeColor: color,
      themeCustomColor: color === "custom" ? validCustomHex : null,
      themeSidebarStyle: sidebarStyle,
    });
  };

  const handleReset = () => {
    setMode(initialMode);
    setColor(initialColor);
    setCustomHex(initialCustom ?? "#dc2626");
    setSidebarStyle(initialSidebar);
    if (livePreview) setPreviewTheme(null);
  };

  return (
    <Panel title={title} description={description} className={className}>
      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <div className="space-y-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <p className="text-sm font-medium">Workspace mode</p>
              <div className="mt-2.5 grid grid-cols-3 gap-2">
                {MODE_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = mode === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      title={opt.description}
                      onClick={() => setMode(opt.value)}
                      className={cn(
                        "flex flex-col items-start rounded-xl border p-2.5 text-left transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        active
                          ? "border-primary bg-accent/60 ring-1 ring-primary"
                          : "border-border bg-card hover:border-foreground/30",
                      )}
                    >
                      <div className="flex w-full items-center justify-between">
                        <Icon className={cn("size-4", active ? "text-primary" : "text-muted-foreground")} />
                        {active && <Check className="size-3.5 text-primary" />}
                      </div>
                      <span className="mt-1.5 text-xs font-semibold">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-sm font-medium">Sidebar design</p>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {SIDEBAR_OPTIONS.map((opt) => {
                  const active = sidebarStyle === opt.value;
                  const previewTokens = resolveSidebarTokens(palette, opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      title={opt.description}
                      onClick={() => setSidebarStyle(opt.value)}
                      className={cn(
                        "flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        active
                          ? "border-primary bg-accent/60 ring-1 ring-primary"
                          : "border-border bg-card hover:border-foreground/30",
                      )}
                    >
                      <span
                        className="size-6 shrink-0 rounded-lg border border-black/15 shadow-xs"
                        style={{
                          background: `linear-gradient(180deg, ${previewTokens.sidebar}, ${previewTokens.sidebarDeep})`,
                        }}
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-semibold">{opt.label}</span>
                        <span className="block truncate text-[11px] text-muted-foreground">
                          {opt.value === "deep" ? "Deep slate" : "Bold color"}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <p className="text-sm font-medium">Theme color</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Changes the sidebar, buttons, highlights, and charts across the whole app.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {THEME_PRESETS.map((preset) => {
                const active = color === preset.key;
                return (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => setColor(preset.key)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      active
                        ? "border-primary bg-accent/60 ring-1 ring-primary"
                        : "border-border bg-card hover:border-foreground/30",
                    )}
                  >
                    <span
                      className="flex size-5 shrink-0 items-center justify-center rounded-full border border-black/15 shadow-xs"
                      style={{ backgroundColor: preset.swatch }}
                    >
                      {active && <Check className="size-3 text-white" strokeWidth={2.8} />}
                    </span>
                    <span className="truncate">{preset.label}</span>
                  </button>
                );
              })}
            </div>

            <div
              className={cn(
                "mt-3 flex flex-wrap items-center gap-3 rounded-xl border p-3 transition-colors",
                color === "custom" ? "border-primary bg-accent/40 ring-1 ring-primary" : "border-border",
              )}
            >
              <button
                type="button"
                onClick={() => setColor("custom")}
                className="flex items-center gap-2 text-sm font-medium"
              >
                <Palette className="size-4 text-muted-foreground" />
                <span>Custom color</span>
              </button>
              <div className="ml-auto flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Pick custom theme color"
                  value={validCustomHex ?? "#dc2626"}
                  onChange={(e) => {
                    setCustomHex(e.target.value);
                    setColor("custom");
                  }}
                  className="h-9 w-11 cursor-pointer rounded-lg border border-border bg-transparent p-0.5"
                />
                <Input
                  value={customHex}
                  onChange={(e) => {
                    setCustomHex(e.target.value);
                    setColor("custom");
                  }}
                  maxLength={7}
                  placeholder="#dc2626"
                  aria-label="Custom hex color"
                  className="w-28 font-mono text-sm uppercase"
                />
              </div>
              {color === "custom" && !validCustomHex && (
                <p className="w-full text-xs text-destructive">
                  Enter a 6-digit hex color like #DC2626 or #111827.
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <Button
              type="submit"
              disabled={saving || (color === "custom" && !validCustomHex)}
            >
              <Sparkles className="size-4" />
              {saving ? "Saving…" : "Save theme"}
            </Button>
            {dirty && (
              <Button type="button" variant="outline" onClick={handleReset} disabled={saving}>
                <RotateCcw className="size-4" /> Reset
              </Button>
            )}
          </div>
        </div>

        {/* Live miniature preview */}
        <div className="flex flex-col justify-between rounded-2xl border border-border bg-muted/50 p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Live preview</span>
            <span className="rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-medium">
              {mode === "light" ? "Light" : mode === "dark" ? "Dark" : "System"} ·{" "}
              {color === "custom" ? validCustomHex ?? "Custom" : palette.label}
            </span>
          </div>
          <div
            className="overflow-hidden rounded-xl border shadow-sm"
            style={{
              backgroundColor: isDarkPreview ? "#090a0d" : "#eef2f6",
              borderColor: isDarkPreview ? "#272932" : "#dce3ec",
              color: isDarkPreview ? "#f4f4f5" : "#0f172a",
            }}
          >
            <div className="grid min-h-[14.5rem] grid-cols-[6rem_1fr]">
              <div
                className="flex flex-col gap-1.5 border-r p-2.5"
                style={{
                  background: `linear-gradient(180deg, ${sidebarTokens.sidebar} 0%, ${sidebarTokens.sidebarDeep} 100%)`,
                  borderColor: sidebarTokens.sidebarBorder,
                  color: sidebarTokens.sidebarFg,
                }}
              >
                <div className="flex items-center gap-1.5 pb-1.5 border-b" style={{ borderColor: sidebarTokens.sidebarBorder }}>
                  <span
                    className="size-4 rounded-md"
                    style={{ backgroundColor: sidebarTokens.sidebarPrimary }}
                  />
                  <span className="h-2 w-10 rounded bg-white/80" />
                </div>
                <div
                  className="mt-1.5 flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[0.68rem] font-semibold text-white"
                  style={{ backgroundColor: sidebarTokens.sidebarAccent }}
                >
                  <span
                    className="h-2.5 w-0.5 rounded-full"
                    style={{ backgroundColor: sidebarTokens.sidebarPrimary }}
                  />
                  Today
                </div>
                <div className="px-2 py-1 text-[0.68rem] opacity-80">Billing</div>
                <div className="px-2 py-1 text-[0.68rem] opacity-80">Tables</div>
                <div className="px-2 py-1 text-[0.68rem] opacity-80">Settings</div>
              </div>
              <div className="flex flex-col">
                <div
                  className="flex h-9 items-center justify-between border-b px-3"
                  style={{
                    backgroundColor: isDarkPreview ? "#121318" : "#ffffff",
                    borderColor: isDarkPreview ? "#272932" : "#dce3ec",
                  }}
                >
                  <span className="h-2 w-20 rounded bg-current opacity-15" />
                  <span
                    className="rounded-md px-2 py-0.5 text-[0.65rem] font-semibold"
                    style={{
                      backgroundColor: isDarkPreview ? palette.darkPrimary : palette.lightPrimary,
                      color: isDarkPreview ? palette.darkPrimaryFg : palette.lightPrimaryFg,
                    }}
                  >
                    + New order
                  </span>
                </div>
                <div className="grid flex-1 gap-2.5 p-3">
                  <div
                    className="rounded-lg p-3"
                    style={{
                      background: `linear-gradient(135deg, ${sidebarTokens.sidebar} 0%, ${sidebarTokens.sidebarDeep} 100%)`,
                      color: "#ffffff",
                    }}
                  >
                    <div className="text-[0.62rem] opacity-75">Sales so far today</div>
                    <div className="mt-0.5 text-base font-bold">₹48,290</div>
                    <div className="mt-2 flex items-end gap-1">
                      {[35, 58, 42, 75, 62, 90].map((h, i) => (
                        <span
                          key={i}
                          className="flex-1 rounded-t-xs"
                          style={{
                            height: `${h * 0.24}px`,
                            backgroundColor: sidebarTokens.sidebarPrimary,
                            opacity: i === 5 ? 1 : 0.4 + i * 0.08,
                          }}
                        />
                      ))}
                    </div>
                  </div>
                  <div
                    className="rounded-lg border px-2.5 py-2 text-[0.65rem]"
                    style={{
                      backgroundColor: isDarkPreview ? "#121318" : "#ffffff",
                      borderColor: isDarkPreview ? "#272932" : "#dce3ec",
                    }}
                  >
                    <span className="font-semibold">Live tables</span>
                    <span className="ml-2 opacity-60">8 active · 4 free</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </form>
    </Panel>
  );
}
