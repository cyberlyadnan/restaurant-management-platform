import type { AlertKind, AlertLang } from "@nodedr-restaurant/types";
import { useSyncExternalStore } from "react";

// Made in code, so there is no sound file to download. Browsers keep a page
// silent until its first tap or key press; `listenForFirstTap` waits for that.
let audio: AudioContext | null = null;
const listeners = new Set<() => void>();

function unlock() {
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return;
  if (!audio) {
    audio = new Ctx();
    audio.onstatechange = () => listeners.forEach((tell) => tell());
    // iOS only lets a page speak later if it spoke once during a tap.
    if ("speechSynthesis" in window) window.speechSynthesis.speak(new SpeechSynthesisUtterance(""));
  }
  if (audio.state !== "running") void audio.resume().then(() => listeners.forEach((tell) => tell()));
}

export function listenForFirstTap(): () => void {
  const events = ["pointerdown", "keydown"] as const;
  events.forEach((name) => window.addEventListener(name, unlock, { passive: true }));
  if (navigator.userActivation?.hasBeenActive) unlock();
  return () => events.forEach((name) => window.removeEventListener(name, unlock));
}

export function useSoundReady(): boolean {
  return useSyncExternalStore((tell) => (listeners.add(tell), () => listeners.delete(tell)), () => audio?.state === "running", () => false);
}

const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/** [start, length, pitch, second pitch], in seconds and hertz. Each kind can be told apart without looking. */
type Note = [number, number, number, number?];
const ring = (at: number): Note[] => Array.from({ length: 10 }, (_, i) => [at + i * 0.05, 0.05, i % 2 ? 1175 : 940] as Note);
const TUNES: Record<AlertKind, { notes: Note[]; length: number; buzz: number[] }> = {
  // A telephone: two warbling bursts.
  call: { notes: [...ring(0), ...ring(0.75)], length: 1.45, buzz: [500, 250, 500] },
  // The bell on the kitchen pass.
  ready: { notes: [[0, 0.9, 1568, 3136], [0.28, 0.9, 1568, 3136], [0.56, 1.2, 2093, 4186]], length: 1.6, buzz: [200, 100, 200, 100, 600] },
  // Rising, for work coming in.
  order: { notes: [[0, 0.16, 659], [0.17, 0.16, 784], [0.34, 0.4, 1047], [0.85, 0.16, 659], [1.02, 0.16, 784], [1.19, 0.4, 1047]], length: 1.65, buzz: [300, 120, 300] },
  online: { notes: [[0, 0.16, 784], [0.17, 0.16, 988], [0.34, 0.5, 1319], [1, 0.5, 1319]], length: 1.6, buzz: [300, 120, 300] },
};

export async function playTune(kind: AlertKind): Promise<void> {
  const { notes, length, buzz } = TUNES[kind];
  if (navigator.userActivation?.hasBeenActive ?? true) navigator.vibrate?.(buzz);
  if (audio?.state === "running") {
    for (const [at, long, ...pitches] of notes) {
      for (const [i, pitch] of pitches.entries()) {
        if (!pitch) continue;
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        const t = audio.currentTime + at;
        osc.type = kind === "ready" ? "sine" : "triangle";
        osc.frequency.value = pitch;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(i ? 0.12 : 0.5, t + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.001, t + long);
        osc.connect(gain).connect(audio.destination);
        osc.start(t);
        osc.stop(t + long + 0.02);
      }
    }
  }
  await pause(length * 1000);
}

const voiceFor = (lang: AlertLang) => window.speechSynthesis.getVoices().find((v) => v.lang.replace("_", "-").toLowerCase().startsWith(lang === "hi" ? "hi" : "en-in"));

/** Without a Hindi voice, Hindi words would be spelled out or skipped, so the caller should send English. */
export function canSpeak(lang: AlertLang): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && (lang === "en" || !!voiceFor("hi"));
}

export function speak(text: string, lang: AlertLang): Promise<void> {
  if (!("speechSynthesis" in window)) return Promise.resolve();
  const said = new Promise<void>((done) => {
    const words = new SpeechSynthesisUtterance(text);
    const voice = voiceFor(lang);
    if (voice) words.voice = voice;
    words.lang = voice?.lang ?? (lang === "hi" ? "hi-IN" : "en-IN");
    words.rate = 0.95;
    words.onend = words.onerror = () => done();
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(words);
  });
  // Some browsers never report the end of a sentence.
  return Promise.race([said, pause(6000)]);
}

export function hush() {
  if (navigator.userActivation?.hasBeenActive ?? true) navigator.vibrate?.(0);
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}
