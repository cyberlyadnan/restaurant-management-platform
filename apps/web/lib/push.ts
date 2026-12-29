import type { AlertLang } from "@nodedr-restaurant/types";
import { api } from "./api";

export type PushState = "on" | "off" | "blocked" | "insecure" | "install" | "unsupported";

const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

const current = async () => (await navigator.serviceWorker?.getRegistration())?.pushManager.getSubscription() ?? null;

export async function pushState(): Promise<PushState> {
  if (!window.isSecureContext) return "insecure";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return isApple() ? "install" : "unsupported";
  if (Notification.permission === "denied") return "blocked";
  return Notification.permission === "granted" && (await current()) ? "on" : "off";
}

const save = (device: PushSubscription, lang: AlertLang) => {
  const { endpoint, keys } = device.toJSON();
  return api.post("/push/devices", { endpoint, keys, lang });
};

/** Must run from a tap: the browser asks for permission here. */
export async function turnPushOn(lang: AlertLang): Promise<PushState> {
  if ((await Notification.requestPermission()) !== "granted") return pushState();
  await navigator.serviceWorker.register("/sw.js");
  const worker = await navigator.serviceWorker.ready;
  const { publicKey } = await api.get<{ publicKey: string }>("/push/key");
  const applicationServerKey = Uint8Array.from(atob(publicKey.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  let device: PushSubscription;
  try {
    device = await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
  } catch {
    // Left over from another installation's key.
    await (await worker.pushManager.getSubscription())?.unsubscribe();
    device = await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
  }
  await save(device, lang);
  return "on";
}

/** This phone now belongs to whoever is signed in, in the language they picked. */
export async function refreshPush(lang: AlertLang): Promise<void> {
  if ((await pushState()) !== "on") return;
  const device = await current();
  if (device) await save(device, lang);
}

/** Also on sign-out, or the phone would keep ringing for someone who has gone home. */
export async function turnPushOff(): Promise<void> {
  const device = window.isSecureContext ? await current() : null;
  if (!device) return;
  await api.delete(`/push/devices?endpoint=${encodeURIComponent(device.endpoint)}`).catch(() => undefined);
  await device.unsubscribe();
}
