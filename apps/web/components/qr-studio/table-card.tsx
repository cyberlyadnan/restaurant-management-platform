import type { Palette } from "./palettes";
import { StyledQr, type QrShape } from "@/components/kit/styled-qr";

export const CARD_DESIGNS = [
  { key: "arch", name: "Arch" },
  { key: "jaali", name: "Jaali" },
  { key: "thali", name: "Thali" },
  { key: "ticket", name: "Kitchen ticket" },
  { key: "plain", name: "Plain" },
] as const;
export type CardDesign = (typeof CARD_DESIGNS)[number]["key"];

// Every measure below is in em, so one card draws the same on screen and at
// print size: only the font size changes. Width is always 40em.
export const CARD_FORMATS = {
  tent: { label: "Table card, A6", width: 105, height: 148, em: 56.4 },
  sticker: { label: "Sticker, 90 mm", width: 90, height: 90, em: 40 },
} as const;
export type CardFormat = keyof typeof CARD_FORMATS;

export interface CardContent {
  restaurant: string;
  table: string;
  headline: string;
  note: string;
  url: string;
  logoUrl: string | null;
  shape: QrShape;
}

const initials = (name: string) => name.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");

export function QrTableCard({ design, format, palette: p, content }: { design: CardDesign; format: CardFormat; palette: Palette; content: CardContent }) {
  const tall = format === "tent";
  const { restaurant, table, headline, note, url, logoUrl, shape } = content;
  const qr = (size: number, extra?: React.CSSProperties) => (
    <div style={{ width: `${size}em`, height: `${size}em`, background: "#fff", borderRadius: "1.6em", padding: "0.5em", ...extra }}>
      <StyledQr value={url} shape={shape} color={p.qr} logo={logoUrl ? { image: logoUrl } : { text: initials(restaurant) }} className="block size-full" />
    </div>
  );
  const display: React.CSSProperties = { fontFamily: "var(--font-display)", fontWeight: 700, lineHeight: 1.05, letterSpacing: "-0.02em" };
  const frame: React.CSSProperties = {
    position: "relative",
    width: "40em",
    height: `${CARD_FORMATS[format].em}em`,
    overflow: "hidden",
    background: p.base,
    color: p.ink,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    textAlign: "center",
  };
  const size = (em: number): React.CSSProperties => ({ fontSize: `${em}em` });

  if (design === "arch") {
    return (
      <div style={frame}>
        <div style={{ position: "absolute", left: "4em", right: "4em", top: tall ? "13.5em" : "5.2em", bottom: 0, background: p.accent, borderRadius: "16em 16em 0 0" }} />
        <div style={{ position: "relative", padding: tall ? "3em 3em 0" : "1.2em 3em 0" }}>
          {tall && <p style={{ ...size(1.5), opacity: 0.85 }}>{restaurant}</p>}
          <p style={{ ...display, ...size(tall ? 3.6 : 2.4), marginTop: "0.15em" }}>{headline}</p>
        </div>
        <div style={{ position: "relative", marginTop: "auto", marginBottom: tall ? "2.4em" : "1em" }}>{qr(tall ? 23 : 22.5)}</div>
        <div style={{ position: "relative", color: p.onAccent, paddingBottom: tall ? "3em" : "1.2em" }}>
          <p style={{ ...display, ...size(tall ? 3 : 2.2) }}>{table}</p>
          {tall && <p style={{ ...size(1.35), marginTop: "0.4em", maxWidth: "20em" }}>{note}</p>}
        </div>
      </div>
    );
  }
  if (design === "jaali") {
    // An eight-point lattice, the pattern cut into stone screens.
    return (
      <div style={frame}>
        <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} aria-hidden>
          <defs>
            <pattern id={`jaali-${p.key}`} width="4em" height="4em" patternUnits="userSpaceOnUse" viewBox="0 0 40 40">
              <path d="M20 2 26 14 38 20 26 26 20 38 14 26 2 20 14 14Z" fill="none" stroke={p.accent} strokeWidth="1.6" />
              <circle cx="0" cy="0" r="5" fill="none" stroke={p.accent} strokeWidth="1.6" /><circle cx="40" cy="0" r="5" fill="none" stroke={p.accent} strokeWidth="1.6" />
              <circle cx="0" cy="40" r="5" fill="none" stroke={p.accent} strokeWidth="1.6" /><circle cx="40" cy="40" r="5" fill="none" stroke={p.accent} strokeWidth="1.6" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#jaali-${p.key})`} opacity="0.55" />
        </svg>
        <div style={{ position: "relative", margin: tall ? "4em" : "2.8em", flex: 1, alignSelf: "stretch", background: p.base, border: `0.25em solid ${p.accent}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-evenly", padding: "1em 2em" }}>
          <div>
            {tall && <p style={{ ...size(1.4), opacity: 0.85 }}>{restaurant}</p>}
            <p style={{ ...display, ...size(tall ? 3 : 2), marginTop: "0.2em" }}>{headline}</p>
          </div>
          {qr(tall ? 21 : 20.5, { borderRadius: "0.6em" })}
          <div>
            <p style={{ ...display, ...size(tall ? 2.8 : 2), color: p.accent }}>{table}</p>
            {tall && <p style={{ ...size(1.25), marginTop: "0.4em" }}>{note}</p>}
          </div>
        </div>
      </div>
    );
  }
  if (design === "thali") {
    const plate = tall ? 37 : 38.4;
    return (
      <div style={{ ...frame, justifyContent: "center" }}>
        {tall && <p style={{ ...display, ...size(3.2), padding: "0 0.8em", marginBottom: "0.7em" }}>{headline}</p>}
        <div style={{ position: "relative", width: `${plate}em`, height: `${plate}em`, borderRadius: "50%", background: p.accent, display: "grid", placeItems: "center" }}>
          <div style={{ position: "absolute", inset: "1em", borderRadius: "50%", border: `0.18em solid ${p.base}`, opacity: 0.5 }} />
          <div style={{ position: "absolute", inset: "2em", borderRadius: "50%", background: "#fff" }} />
          <div style={{ position: "relative", color: p.qr, display: "flex", flexDirection: "column", alignItems: "center" }}>
            {qr(tall ? 20.5 : 21, { borderRadius: 0 })}
            <p style={{ ...display, ...size(1.9), marginTop: "0.1em" }}>{table}</p>
          </div>
        </div>
        {tall && (
          <>
            <p style={{ ...size(1.35), marginTop: "1.4em", padding: "0 2em" }}>{note}</p>
            <p style={{ ...size(1.35), marginTop: "0.3em", color: p.accent }}>{restaurant}</p>
          </>
        )}
      </div>
    );
  }
  if (design === "ticket") {
    const mono: React.CSSProperties = { fontFamily: "var(--font-geist-mono), monospace" };
    const zigzag = "conic-gradient(from 135deg at top, #0000, #000 1deg 89deg, #0000 90deg) top/1.6em 0.8em repeat-x, conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) bottom/1.6em 0.8em repeat-x, linear-gradient(#000 0 0) center/100% calc(100% - 1.6em) no-repeat";
    return (
      <div style={{ ...frame, justifyContent: "center" }}>
        <div style={{ ...mono, background: "#fffdf7", color: "#1c1a17", width: tall ? "31em" : "33em", padding: tall ? "2.6em 2em" : "1.6em 1.5em", WebkitMask: zigzag, mask: zigzag }}>
          <p style={{ ...size(1.35), fontWeight: 600 }}>{restaurant}</p>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", borderBlock: "0.15em dashed #1c1a17", margin: "0.7em 0", padding: "0.5em 0", ...size(tall ? 1.8 : 1.5) }}>
            <span>For</span><strong>{table}</strong>
          </div>
          <div style={{ display: "grid", placeItems: "center" }}>{qr(tall ? 21.5 : 20.5, { background: "transparent", borderRadius: 0 })}</div>
          <p style={{ ...display, ...size(tall ? 2.6 : 1.8), marginTop: "0.3em" }}>{headline}</p>
          {tall && <p style={{ ...size(1.15), marginTop: "0.6em", lineHeight: 1.4 }}>{note}</p>}
        </div>
      </div>
    );
  }
  return (
    <div style={{ ...frame, background: "#fff", color: "#16211c", alignItems: "flex-start", textAlign: "left", padding: tall ? "3.4em" : "2.2em", justifyContent: "space-between" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: "0.9em", background: p.accent }} />
      <p style={{ ...display, ...size(tall ? 3.9 : 2.3), color: p.qr }}>{headline}</p>
      {qr(tall ? 26 : 24, { borderRadius: 0, padding: 0, marginLeft: "-1em" })}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", alignSelf: "stretch", gap: "1em" }}>
        <p style={{ ...display, ...size(tall ? 3 : 2.1) }}>{table}</p>
        <p style={{ ...size(1.25), textAlign: "right", opacity: 0.75, maxWidth: "15em" }}>{tall ? note : restaurant}</p>
      </div>
    </div>
  );
}
