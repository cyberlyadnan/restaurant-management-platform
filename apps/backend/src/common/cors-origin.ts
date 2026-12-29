const PRIVATE_HOST =
  /^(10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/;

/**
 * Who may call this server from a browser. While developing, phones on the same
 * Wi-Fi open the site by this computer's address, so that is allowed too, on
 * the same port only. In production it is CORS_ORIGIN and nothing else.
 */
export function corsOrigin():
  | string
  | ((
      origin: string | undefined,
      done: (err: Error | null, allow?: boolean) => void,
    ) => void) {
  const allowed = process.env.CORS_ORIGIN ?? 'http://localhost:1995';
  if (process.env.NODE_ENV === 'production') return allowed;
  return (origin, done) =>
    done(null, !origin || origin === allowed || onLan(origin, allowed));
}

export function onLan(origin: string, allowed: string): boolean {
  try {
    const url = new URL(origin);
    return (
      PRIVATE_HOST.test(url.hostname) && url.port === new URL(allowed).port
    );
  } catch {
    return false;
  }
}
