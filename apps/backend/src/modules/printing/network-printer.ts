import { Socket } from 'node:net';
import { SELF_HOSTED } from '../../editions/edition';

// Printer addresses are typed in by restaurants. On a shared cloud server a
// socket to "any host" would let one tenant probe the provider's own network,
// so direct printing is only on where the server sits in the restaurant:
// self-hosted copies, local development, or an explicit opt-in.
export function directPrintingAllowed(): boolean {
  return (
    SELF_HOSTED ||
    process.env.NODE_ENV !== 'production' ||
    process.env.ALLOW_DIRECT_PRINTING === 'true'
  );
}

/** Printers live on the LAN; anything else is a typo or an attack. */
export function isLanAddress(host: string): boolean {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!m) return false;
  const [a, b, c, d] = m.slice(1).map(Number);
  if ([a, b, c, d].some((n) => n > 255)) return false;
  return (
    a === 10 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 127 && process.env.NODE_ENV !== 'production')
  );
}

export function sendToNetworkPrinter(
  host: string,
  port: number,
  data: Buffer,
  timeoutMs = 5000,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const socket = new Socket();
    const fail = (message: string) => {
      socket.destroy();
      reject(new Error(message));
    };
    socket.setTimeout(timeoutMs, () =>
      fail(`Printer at ${host}:${port} did not respond`),
    );
    socket.once('error', (err: NodeJS.ErrnoException) =>
      fail(
        err.code === 'ECONNREFUSED'
          ? `Printer at ${host}:${port} refused the connection. Check it is switched on.`
          : `Could not reach the printer at ${host}:${port} (${err.code ?? err.message})`,
      ),
    );
    socket.once('close', (hadError) => {
      if (!hadError) resolve();
    });
    socket.connect(port, host, () => socket.end(data));
  });
}
