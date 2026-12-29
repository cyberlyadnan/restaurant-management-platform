"use client";

import { DEFAULT_UI_THEME, type SidebarStyle, type ThemeColorPreset, type ThemeMode, type UiTheme, type UpdateThemeSettingsDto } from "@nodedr-restaurant/types";
import { Check, Monitor, Moon, Pipette, Sun } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Panel } from "@/components/kit/page";
import { useServerTheme } from "@/components/providers/theme-sync";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { brandOf, isHex, THEME_PRESETS, themeTokens, type ThemeTokens } from "@/lib/theme-engine";
import { cn } from "@/lib/utils";

const MODES: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "Same as device", icon: Monitor },
];
const SIDEBARS: { value: SidebarStyle; label: string; note: string }[] = [
  { value: "deep", label: "Deep", note: "A dark shade of your colour" },
  { value: "vibrant", label: "Bold", note: "Your colour itself" },
];

interface Props {
  title?: string;
  description?: string;
  initialTheme?: Partial<UiTheme> | null;
  saving?: boolean;
  className?: string;
  /** Off when the look belongs to someone else, like a restaurant seen from the admin console. */
  livePreview?: boolean;
  onSave: (dto: UpdateThemeSettingsDto) => void;
}

export function ThemeCustomizer(props: Props) {
  const initial: UiTheme = { ...DEFAULT_UI_THEME, ...props.initialTheme, customColor: props.initialTheme?.customColor ?? null };
  // A new key after saving, so the form starts again from what the server holds.
  return <CustomizerForm key={JSON.stringify(initial)} {...props} initial={initial} />;
}

function CustomizerForm({ title = "Look and colours", description, initial, saving, className, livePreview = true, onSave }: Props & { initial: UiTheme }) {
  const { setPreviewTheme, chooseMode } = useServerTheme();
  const [mode, setMode] = useState(initial.mode);
  const [color, setColor] = useState<ThemeColorPreset>(initial.color);
  const [hex, setHex] = useState(initial.customColor ?? brandOf(initial));
  const [sidebarStyle, setSidebarStyle] = useState(initial.sidebarStyle);

  const validHex = isHex(hex) ? hex.toLowerCase() : null;
  const current = useMemo<UiTheme>(
    () => ({ mode, color, customColor: color === "custom" ? validHex : initial.customColor, sidebarStyle }),
    [mode, color, validHex, initial.customColor, sidebarStyle],
  );
  const dirty = JSON.stringify(current) !== JSON.stringify({ mode: initial.mode, color: initial.color, customColor: initial.customColor, sidebarStyle: initial.sidebarStyle });

  // The whole screen tries the look on before it is saved.
  useEffect(() => {
    setPreviewTheme(dirty && livePreview ? current : null);
    return () => setPreviewTheme(null);
  }, [dirty, current, livePreview, setPreviewTheme]);

  const pickHex = (value: string) => {
    setHex(value);
    setColor("custom");
  };
  const reset = () => {
    setMode(initial.mode);
    setColor(initial.color);
    setHex(initial.customColor ?? brandOf(initial));
    setSidebarStyle(initial.sidebarStyle);
  };

  return (
    <Panel title={title} description={description} className={cn("@container", className)}>
      <form
        className="space-y-8"
        onSubmit={(event) => {
          event.preventDefault();
          if (color === "custom" && !validHex) return;
          if (livePreview) chooseMode(null);
          onSave({ themeMode: mode, themeColor: color, themeCustomColor: color === "custom" ? validHex : null, themeSidebarStyle: sidebarStyle });
        }}
      >
        <fieldset>
          <legend className="text-sm font-medium">Light or dark</legend>
          <div role="radiogroup" aria-label="Light or dark" className="mt-3 grid grid-cols-1 gap-3 @md:grid-cols-3">
            {MODES.map(({ value, label, icon: Icon }) => (
              <Choice key={value} active={mode === value} onClick={() => setMode(value)} className="flex items-center gap-3 p-2 @md:block">
                <span className="flex h-16 w-28 shrink-0 overflow-hidden rounded-lg border @md:h-28 @md:w-full" aria-hidden>
                  {value === "system" ? (
                    <>
                      <Miniature tokens={themeTokens(current, "light")} />
                      <Miniature tokens={themeTokens(current, "dark")} />
                    </>
                  ) : (
                    <Miniature tokens={themeTokens(current, value)} />
                  )}
                </span>
                <span className="flex items-center gap-2 px-1 text-sm font-medium @md:pt-2.5 @md:pb-1">
                  <Icon className="size-4 text-muted-foreground" /> {label}
                </span>
              </Choice>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-medium">Your colour</legend>
          <p className="mt-0.5 text-sm text-muted-foreground">Used for the sidebar, buttons and charts.</p>
          <div role="radiogroup" aria-label="Your colour" className="mt-3 grid grid-cols-4 gap-x-2 gap-y-4 @md:grid-cols-8">
            {THEME_PRESETS.map((preset) => (
              <button key={preset.key} type="button" role="radio" aria-checked={color === preset.key} onClick={() => setColor(preset.key)} className="group flex min-w-0 flex-col items-center gap-2 rounded-xl py-1 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <span className={cn("flex size-11 items-center justify-center rounded-full text-white ring-offset-3 ring-offset-card transition-shadow", color === preset.key ? "ring-2 ring-foreground" : "group-hover:ring-2 group-hover:ring-border")} style={{ background: preset.brand }}>
                  {color === preset.key && <Check className="size-5" strokeWidth={2.6} />}
                </span>
                <span className={cn("max-w-full truncate", color !== preset.key && "text-muted-foreground")}>{preset.label}</span>
              </button>
            ))}
          </div>
          <div className={cn("mt-5 flex flex-wrap items-center gap-3 rounded-xl border p-3", color === "custom" && "border-primary ring-1 ring-primary")}>
            <label className="flex min-w-0 flex-1 basis-56 cursor-pointer items-center gap-3 text-sm font-medium">
              <span className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full text-white" style={{ background: validHex ?? "var(--muted-foreground)" }}>
                <Pipette className="size-4 mix-blend-difference" />
                <input type="color" aria-label="Pick your own colour" value={validHex ?? "#0b7a56"} onChange={(e) => pickHex(e.target.value)} className="absolute inset-0 size-full cursor-pointer opacity-0" />
              </span>
              <span>
                Match your logo
                <span className="block font-normal text-muted-foreground">Pick any colour or paste its code</span>
              </span>
            </label>
            <Input value={hex} onChange={(e) => pickHex(e.target.value.trim())} maxLength={7} aria-label="Colour code" aria-invalid={color === "custom" && !validHex} className="w-28 font-mono uppercase" />
            {color === "custom" && !validHex && <p className="w-full text-sm text-destructive">A colour code looks like #A3123F.</p>}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-medium">Sidebar</legend>
          <div role="radiogroup" aria-label="Sidebar" className="mt-3 grid gap-3 @md:grid-cols-2">
            {SIDEBARS.map((option) => {
              const t = themeTokens({ ...current, sidebarStyle: option.value }, mode === "dark" ? "dark" : "light");
              return (
                <Choice key={option.value} active={sidebarStyle === option.value} onClick={() => setSidebarStyle(option.value)} className="flex items-center gap-3 p-3">
                  <span className="flex h-14 w-20 shrink-0 flex-col justify-center gap-1.5 rounded-lg px-2.5" style={{ background: t.sidebar }} aria-hidden>
                    <span className="flex h-3.5 items-center rounded px-1" style={{ background: t["sidebar-accent"] }}><span className="size-1.5 rounded-full" style={{ background: t["sidebar-primary"] }} /></span>
                    <span className="ml-1 h-1 w-9 rounded-full opacity-70" style={{ background: t["sidebar-foreground"] }} />
                    <span className="ml-1 h-1 w-7 rounded-full opacity-70" style={{ background: t["sidebar-foreground"] }} />
                  </span>
                  <span className="text-sm font-medium">
                    {option.label}
                    <span className="block font-normal text-muted-foreground">{option.note}</span>
                  </span>
                </Choice>
              );
            })}
          </div>
        </fieldset>

        <div className="flex flex-wrap items-center gap-2 border-t pt-5">
          <Button type="submit" disabled={saving || !dirty || (color === "custom" && !validHex)}>{saving ? "Saving…" : "Save look"}</Button>
          {dirty && <Button type="button" variant="ghost" onClick={reset} disabled={saving}>Undo</Button>}
          <p className="text-sm text-muted-foreground">{!livePreview ? "The pictures above show the look. It reaches the restaurant when you save." : dirty ? "You are trying this on. Nobody else sees it until you save." : "Everyone on your team sees this look."}</p>
        </div>
      </form>
    </Panel>
  );
}

function Choice({ active, onClick, className, children }: { active: boolean; onClick: () => void; className?: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={cn("min-w-0 rounded-xl border text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", active ? "border-primary bg-accent/50 ring-1 ring-primary" : "hover:border-muted-foreground/50", className)}
    >
      {children}
    </button>
  );
}

/** The app at postage-stamp size, in real colours. */
function Miniature({ tokens: t }: { tokens: ThemeTokens }) {
  return (
    <span className="flex min-w-0 flex-1" style={{ background: t.background }}>
      <span className="flex w-1/4 flex-col gap-1 p-1.5" style={{ background: t.sidebar }}>
        <span className="h-1.5 rounded-sm" style={{ background: t["sidebar-primary"] }} />
        <span className="h-1.5 rounded-sm" style={{ background: t["sidebar-accent"] }} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1.5 p-2">
        <span className="flex-1 rounded" style={{ background: t.hero }} />
        <span className="flex flex-1 gap-1.5">
          <span className="flex-1 rounded border p-1" style={{ background: t.card, borderColor: t.border }}><span className="block h-1 w-2/3 rounded-full" style={{ background: t["muted-foreground"] }} /></span>
          <span className="flex-1 rounded border p-1" style={{ background: t.card, borderColor: t.border }}><span className="block h-1 w-2/3 rounded-full" style={{ background: t.primary }} /></span>
        </span>
      </span>
    </span>
  );
}
