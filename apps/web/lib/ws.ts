// NEXT_PUBLIC_* values are baked in at build time, so a literal host here
// would point every tablet on the network at its own localhost. Without the
// variable, the socket goes to whatever host served this page.
export function wsUrl(): string {
  if (process.env.NEXT_PUBLIC_WS_URL) return process.env.NEXT_PUBLIC_WS_URL;
  if (typeof window === "undefined") return "http://localhost:4000";
  return `${window.location.protocol}//${window.location.hostname}:4000`;
}
