export interface Palette {
  key: string;
  name: string;
  /** Main surface. */
  base: string;
  /** Text on the main surface. */
  ink: string;
  accent: string;
  /** Text on the accent. */
  onAccent: string;
  /** Dark enough to scan on white. */
  qr: string;
}
export const PALETTES: Palette[] = [
  { key: "evergreen", name: "Evergreen", base: "#0c3b2d", ink: "#f7f4ea", accent: "#f2a93b", onAccent: "#22180a", qr: "#0c3b2d" },
  { key: "chilli", name: "Chilli", base: "#a3261c", ink: "#fff6ea", accent: "#ffc65c", onAccent: "#3a1206", qr: "#6f150f" },
  { key: "midnight", name: "Midnight", base: "#15213b", ink: "#eef2fb", accent: "#7fd1c4", onAccent: "#0b2a27", qr: "#15213b" },
  { key: "paper", name: "Paper", base: "#fbf7ee", ink: "#26201a", accent: "#c4552d", onAccent: "#ffffff", qr: "#26201a" },
  { key: "mint", name: "Mint", base: "#dcefe3", ink: "#0e3426", accent: "#0b7a56", onAccent: "#ffffff", qr: "#0e3426" },
  { key: "charcoal", name: "Charcoal", base: "#1d1d1b", ink: "#f4f1ea", accent: "#e8dcc2", onAccent: "#1d1d1b", qr: "#1d1d1b" },
];
