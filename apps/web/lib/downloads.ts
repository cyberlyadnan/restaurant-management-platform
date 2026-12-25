/** A download link that the API counts, then forwards. */
export function downloadHref(channel: string): string {
  return `/api/v1/downloads/go/${channel}`;
}
