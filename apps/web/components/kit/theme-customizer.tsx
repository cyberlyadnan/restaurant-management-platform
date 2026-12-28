"use client";

import {
  DEFAULT_UI_THEME,
  THEME_MODES,
  type ThemeColorPreset,
  type ThemeMode,
  type UiTheme,
  type UpdateThemeSettingsDto,
} from "@nodedr-restaurant/types";
import { Check, Monitor, Moon, Palette, RotateCcw, Sun } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Panel } from "@/components/kit/page";
import { useServerTheme } from "@/components/providers/theme-sync";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { THEME_PRESETS, resolvePalette } from "@/lib/theme-engine";
import { cn } from "@/lib/utils";

const MODE_OPTIONS: { value: ThemeMode; label: string; description: string; icon: typeof Sun }[] = [
  { value: "light", label: "White", description: "Clean white sidebar & surfaces", icon: Sun },
  { value: "dark", label: "Dark", description: "Low-glare dark workspace", icon: Moon },
  { value: "system", label: "System", description: "Match device appearance", icon: Monitor },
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
  const initialKey = `${initialMode}:${initialColor}:${initialCustom ?? ""}`;

  return (
    <ThemeCustomizerForm
      key={initialKey}
      title={title}
      description={description}
      initialMode={initialMode}
      initialColor={initialColor}
      initialCustom={initialCustom}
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
  saving?: boolean;
  livePreview: boolean;
  className?: string;
  onSave: (dto: UpdateThemeSettingsDto) => void;
}) {
  const { setPreviewTheme } = useServerTheme();

  const [mode, setMode] = useState<ThemeMode>(initialMode);
  const [color, setColor] = useState<ThemeColorPreset>(initialColor);
  const [customHex, setCustomHex] = useState<string>(initialCustom ?? "#dc2626");

  const validCustomHex = /^#[0-9a-fA-F]{6}$/.test(customHex)
    ? customHex.toLowerCase()
    : null;

  const current = useMemo<UiTheme>(
    () => ({
      mode,
      color,
      customColor: color === "custom" ? validCustomHex : initialCustom,
    }),
    [mode, color, validCustomHex, initialCustom],
  );

  const dirty =
    current.mode !== initialMode ||
    current.color !== initialColor ||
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
  const isDarkPreview = mode === "dark";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (color === "custom" && !validCustomHex) return;
    onSave({
      themeMode: mode,
      themeColor: color,
      themeCustomColor: color === "custom" ? validCustomHex : null,
    });
  };

  const handleReset = () => {
    setMode(initialMode);
    setColor(initialColor);
    setCustomHex(initialCustom ?? "#dc2626");
    if (livePreview) setPreviewTheme(null);
  };

  return (
    <Panel title={title} description={description} className={className}>
      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <div className="space-y-6">
          <div>
            <p className="text-sm font-medium">Surface mode</p>
            <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
              {MODE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = mode === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setMode(opt.value)}
                    className={cn(
                      "flex flex-col items-start rounded-xl border p-3 text-left transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      active
                        ? "border-primary bg-accent/60 ring-1 ring-primary"
                        : "border-border bg-card hover:border-foreground/30",
                    )}
                  >
                    <div className="flex w-full items-center justify-between">
                      <Icon className={cn("size-4", active ? "text-primary" : "text-muted-foreground")} />
                      {active && <Check className="size-4 text-primary" />}
                    </div>
                    <span className="mt-2 text-sm font-semibold">{opt.label}</span>
                    <span className="text-xs text-muted-foreground">{opt.description}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-sm font-medium">Theme color</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Choose a preset or pick any custom color below.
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
        <div className="flex flex-col justify-between rounded-2xl border border-border bg-muted/40 p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Live preview</span>
            <span className="rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-medium">
              {mode === "light" ? "White" : mode === "dark" ? "Dark" : "System"} ·{" "}
              {color === "custom" ? validCustomHex ?? "Custom" : palette.label}
            </span>
          </div>
          <div
            className="overflow-hidden rounded-xl border shadow-sm"
            style={{
              backgroundColor: isDarkPreview ? "#09090b" : "#f8fafc",
              borderColor: isDarkPreview ? "#27272a" : "#e2e8f0",
              color: isDarkPreview ? "#f4f4f5" : "#0f172a",
            }}
          >
            <div className="grid min-h-[13.5rem] grid-cols-[5.5rem_1fr]">
              <div
                className="flex flex-col gap-2 border-r p-2.5"
                style={{
                  backgroundColor: isDarkPreview ? "#0e0e11" : "#ffffff",
                  borderColor: isDarkPreview ? "#27272a" : "#e2e8f0",
                }}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="size-4 rounded-md"
                    style={{
                      backgroundColor: isDarkPreview ? palette.darkPrimary : palette.lightPrimary,
                    }}
                  />
                  <span className="h-2 w-10 rounded bg-current opacity-20" />
                </div>
                <div
                  className="mt-2 rounded-md px-2 py-1.5 text-[0.68rem] font-semibold"
                  style={{
                    backgroundColor: isDarkPreview ? palette.darkAccent : palette.lightAccent,
                    color: isDarkPreview ? palette.darkAccentFg : palette.lightAccentFg,
                  }}
                >
                  Today
                </div>
                <div className="px-2 py-1 text-[0.68rem] opacity-60">Billing</div>
                <div className="px-2 py-1 text-[0.68rem] opacity-60">Tables</div>
                <div className="px-2 py-1 text-[0.68rem] opacity-60">Settings</div>
              </div>
              <div className="flex flex-col">
                <div
                  className="flex h-9 items-center justify-between border-b px-3"
                  style={{
                    backgroundColor: isDarkPreview ? "#121215" : "#ffffff",
                    borderColor: isDarkPreview ? "#27272a" : "#e2e8f0",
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
                    className="rounded-lg border p-3"
                    style={{
                      backgroundColor: isDarkPreview ? "#121215" : "#ffffff",
                      borderColor: isDarkPreview ? "#27272a" : "#e2e8f0",
                    }}
                  >
                    <div className="text-[0.65rem] opacity-60">Today&apos;s sales</div>
                    <div className="mt-0.5 text-base font-bold">₹48,290</div>
                    <div className="mt-2 flex items-end gap-1">
                      {[35, 58, 42, 75, 62, 90].map((h, i) => (
                        <span
                          key={i}
                          className="h-6 flex-1 rounded-t-xs"
                          style={{
                            height: `${h * 0.28}px`,
                            backgroundColor: isDarkPreview ? palette.darkPrimary : palette.lightPrimary,
                            opacity: i === 5 ? 1 : 0.35 + i * 0.1,
                          }}
                        />
                      ))}
                    </div>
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
