const LOCAL = /^(localhost|127\.0\.0\.1)$/;

// NEXT_PUBLIC_* values are baked in at build time, so a literal "localhost"
// here would point every phone on the network at itself. Such an address is
// swapped for whatever host served this page.
export function wsUrl(): string {
  const configured = process.env.NEXT_PUBLIC_WS_URL;
  if (typeof window === "undefined") return configured || "http://localhost:4000";
  const { protocol, hostname } = window.location;
  if (!configured) return `${protocol}//${hostname}:4000`;
  const url = new URL(configured);
  if (LOCAL.test(url.hostname) && !LOCAL.test(hostname)) url.hostname = hostname;
  return url.origin;
}
