import type { AlertKind, AlertLang } from "@nodedr-restaurant/types";
import { useSyncExternalStore } from "react";

/** Kept on the device: a loud kitchen screen and a quiet office laptop need different answers. */
export interface AlertPrefs {
  sound: boolean;
  voice: boolean;
  lang: AlertLang;
  off: AlertKind[];
}

const KEY = "restropulse_alerts";
const QUIET: AlertPrefs = { sound: false, voice: false, lang: "en", off: [] };
const listeners = new Set<() => void>();
let cached: AlertPrefs | null = null;

export function alertPrefs(): AlertPrefs {
  if (typeof window === "undefined") return QUIET;
  if (cached) return cached;
  const fresh: AlertPrefs = {
    sound: localStorage.getItem("nodedr_notifications_muted") !== "1",
    voice: true,
    lang: navigator.language.startsWith("hi") ? "hi" : "en",
    off: [],
  };
  try {
    cached = { ...fresh, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    cached = fresh;
  }
  return cached!;
}

export function setAlertPrefs(change: Partial<AlertPrefs>) {
  cached = { ...alertPrefs(), ...change };
  localStorage.setItem(KEY, JSON.stringify(cached));
  listeners.forEach((tell) => tell());
}

export function useAlertPrefs(): AlertPrefs {
  return useSyncExternalStore((tell) => (listeners.add(tell), () => listeners.delete(tell)), alertPrefs, () => QUIET);
}
