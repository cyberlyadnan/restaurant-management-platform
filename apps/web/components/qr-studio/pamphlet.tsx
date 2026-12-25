/* eslint-disable @next/next/no-img-element -- printed at its natural size from a user upload */
import type { Palette } from "./palettes";
import { StyledQr, type QrShape } from "@/components/kit/styled-qr";

export const PAMPHLET_DESIGNS = [
  { key: "poster", name: "Poster" },
  { key: "menu", name: "Menu page" },
  { key: "coupon", name: "Coupon" },
] as const;
export type PamphletDesign = (typeof PAMPHLET_DESIGNS)[number]["key"];
export const PAMPHLET_SIZES = { A5: { width: 148, height: 210 }, A4: { width: 210, height: 297 } } as const;

export interface PamphletContent {
  restaurant: string;
  headline: string;
  detail: string;
  offer: string;
  code: string;
  dishes: { name: string; price: string; image: string | null; veg: boolean }[];
  address: string;
  phone: string;
  url: string;
  qrLabel: string;
  shape: QrShape;
}

// 60em wide and 85em tall at any paper size.
export function Pamphlet({ design, palette: p, content: c }: { design: PamphletDesign; palette: Palette; content: PamphletContent }) {
  const display: React.CSSProperties = { fontFamily: "var(--font-display)", fontWeight: 700, lineHeight: 0.98, letterSpacing: "-0.03em" };
  const page: React.CSSProperties = { position: "relative", width: "60em", height: "85.1em", overflow: "hidden", background: p.base, color: p.ink, display: "flex", flexDirection: "column" };
  const photo = c.dishes.find((d) => d.image)?.image;
  const qr = (size: number) => (
    <div style={{ width: `${size}em`, height: `${size}em`, padding: "0.4em", background: "#fff", borderRadius: "1.2em", flexShrink: 0 }}>
      <StyledQr value={c.url} shape={c.shape} color={p.qr} className="block size-full" />
    </div>
  );
  const contact = (
    <div style={{ minWidth: 0 }}>
      <p style={{ ...display, fontSize: "2.2em", lineHeight: 1.1 }}>{c.restaurant}</p>
      <p style={{ fontSize: "1.35em", marginTop: "0.5em", lineHeight: 1.4 }}>{c.address}</p>
      {c.phone && <p style={{ fontSize: "1.7em", fontWeight: 600, marginTop: "0.3em" }}>{c.phone}</p>}
    </div>
  );
  const price = (d: PamphletContent["dishes"][number], size: number) => (
    <li key={d.name} style={{ display: "flex", alignItems: "baseline", gap: "0.6em", fontSize: `${size}em` }}>
      <span style={{ width: "0.8em", height: "0.8em", flexShrink: 0, display: "grid", placeItems: "center", background: "#fff", border: `0.1em solid ${d.veg ? "#16803f" : "#b3261e"}`, borderRadius: "0.12em", alignSelf: "center" }}>
        <span style={{ width: "0.38em", height: "0.38em", borderRadius: "50%", background: d.veg ? "#16803f" : "#b3261e" }} />
      </span>
      <span style={{ fontWeight: 600 }}>{d.name}</span>
      <span style={{ flex: 1, borderBottom: "0.1em dotted currentColor", opacity: 0.4 }} />
      <span style={{ fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{d.price}</span>
    </li>
  );

  if (design === "poster") {
    return (
      <div style={page}>
        <div style={{ padding: "4.5em 4.5em 0" }}>
          <p style={{ fontSize: "1.8em", fontWeight: 600, color: p.accent }}>{c.restaurant}</p>
          <p style={{ ...display, fontSize: c.headline.length > 34 ? "6em" : "7.6em", marginTop: "0.25em" }}>{c.headline}</p>
          <p style={{ fontSize: "2em", marginTop: "0.9em", lineHeight: 1.35, maxWidth: "24em" }}>{c.detail}</p>
        </div>
        <div style={{ position: "relative", flex: 1, minHeight: 0, marginTop: "2em" }}>
          <div style={{ position: "absolute", left: "8em", right: "-10em", top: 0, height: "64em", borderRadius: "50%", background: p.accent, overflow: "hidden" }}>
            {photo && <img src={photo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
          </div>
          {!photo && c.dishes.length > 0 && (
            <ul style={{ position: "absolute", left: "18.5em", right: "4.5em", top: "8em", color: p.onAccent, display: "grid", gap: "1.1em" }}>{c.dishes.slice(0, 5).map((d) => price(d, 1.7))}</ul>
          )}
          {c.offer && (
            <div style={{ position: "absolute", left: "3.5em", top: "2em", width: "14em", height: "14em", borderRadius: "50%", background: p.ink, color: p.base, display: "grid", placeItems: "center", textAlign: "center", transform: "rotate(-8deg)", padding: "1.5em" }}>
              <p style={{ ...display, fontSize: "2.7em" }}>{c.offer}</p>
            </div>
          )}
        </div>
        <div style={{ position: "relative", background: p.base, padding: "2.6em 4.5em 3.4em", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "2em" }}>
          {contact}
          <div style={{ display: "flex", alignItems: "center", gap: "1.2em" }}><p style={{ fontSize: "1.4em", textAlign: "right", maxWidth: "7em", lineHeight: 1.3 }}>{c.qrLabel}</p>{qr(12)}</div>
        </div>
      </div>
    );
  }
  if (design === "menu") {
    return (
      <div style={page}>
        <div style={{ background: p.accent, color: p.onAccent, padding: "4em 4.5em 3.4em" }}>
          <p style={{ ...display, fontSize: "5.8em" }}>{c.restaurant}</p>
          <p style={{ fontSize: "2em", marginTop: "0.6em", lineHeight: 1.3 }}>{c.headline}</p>
        </div>
        <ul style={{ flex: 1, padding: "3.4em 4.5em", display: "flex", flexDirection: "column", justifyContent: "space-evenly" }}>{c.dishes.map((d) => price(d, c.dishes.length > 8 ? 1.8 : 2.2))}</ul>
        {(c.offer || c.detail) && (
          <div style={{ margin: "0 4.5em 1em", padding: "1.6em 0", borderTop: `0.3em solid ${p.accent}` }}>
            <p style={{ fontSize: "1.7em", lineHeight: 1.35 }}>{c.offer && <strong>{c.offer}. </strong>}{c.detail}</p>
          </div>
        )}
        <div style={{ padding: "0 4.5em 3.4em", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "2em" }}>
          {contact}
          <div style={{ textAlign: "center" }}>{qr(12)}<p style={{ fontSize: "1.2em", marginTop: "0.5em" }}>{c.qrLabel}</p></div>
        </div>
      </div>
    );
  }
  return (
    <div style={{ ...page, background: p.accent, color: p.onAccent }}>
      <div style={{ padding: "4.5em 4.5em 3em" }}>
        <p style={{ fontSize: "1.8em", fontWeight: 600 }}>{c.restaurant}</p>
        <p style={{ ...display, fontSize: "5.4em", marginTop: "0.3em" }}>{c.headline}</p>
        <p style={{ fontSize: "1.9em", marginTop: "0.8em", lineHeight: 1.35, maxWidth: "26em" }}>{c.detail}</p>
        {c.dishes.length > 0 && <ul style={{ marginTop: "3em", display: "grid", gap: "0.9em" }}>{c.dishes.slice(0, 4).map((d) => price(d, 1.8))}</ul>}
      </div>
      <div style={{ marginTop: "auto", padding: "0 3em 3em" }}>
        <div style={{ position: "relative", background: p.base, color: p.ink, borderRadius: "2em", padding: "3em" }}>
          <p style={{ ...display, fontSize: "7em" }}>{c.offer || "A treat for you"}</p>
          {c.code && <p style={{ fontSize: "1.8em", marginTop: "0.7em" }}>Say <strong style={{ fontFamily: "var(--font-geist-mono), monospace", color: p.accent }}>{c.code}</strong> at the counter</p>}
          <div style={{ position: "relative", borderTop: `0.25em dashed ${p.accent}`, margin: "2.4em -3em 2em" }}>
            {(["left", "right"] as const).map((side) => <span key={side} style={{ position: "absolute", top: "-1.6em", [side]: "-1.6em", width: "3.2em", height: "3.2em", borderRadius: "50%", background: p.accent }} />)}
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "2em" }}>
            {contact}
            <div style={{ textAlign: "center" }}>{qr(12)}<p style={{ fontSize: "1.2em", marginTop: "0.5em" }}>{c.qrLabel}</p></div>
          </div>
        </div>
      </div>
    </div>
  );
}
