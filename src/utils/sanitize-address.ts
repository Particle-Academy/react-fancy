/** A bounded, readable image address; never markup. The actual href is separate. */
export function imageAddressText(address: string, maximum = 200, srcset = false): { text: string; linkable: boolean } {
  const limit = Number.isFinite(maximum) ? Math.max(1, Math.floor(maximum)) : 200;
  const shorten = (text: string, length = limit): string => text.length > length ? `${text.slice(0, Math.max(0, length - 1))}…` : text;
  if (/^\s*data:/i.test(address)) {
    const type = /^\s*data:([\w.+-]+\/[\w.+-]+)/i.exec(address)?.[1].toLowerCase();
    return { text: shorten(`data:${type ?? ""}`), linkable: false };
  }
  if (srcset) return { text: shorten(address), linkable: false };
  try {
    const url = new URL(address);
    if (url.host) {
      if (url.protocol.length > limit) return { text: shorten(address), linkable: false };
      // A usable DNS host is bounded independently of the path. Do not display
      // or link a huge malformed authority as if its truncated prefix were it.
      if (url.hostname.length > 254) return { text: `${url.protocol}//[invalid host]`, linkable: false };
      const authority = `${url.protocol}//${url.host}`;
      const text = `${authority}${url.pathname}${url.search}${url.hash}`;
      // Keep the whole real host, even when it uses most of the soft limit.
      // In particular, never present a URL's user-info as its host.
      return { text: shorten(text, Math.max(limit, authority.length + 1)), linkable: true };
    }
  } catch {
    // Relative or malformed input remains bounded plain text; the URL policy
    // separately decides whether it can have an href.
  }
  return { text: shorten(address), linkable: true };
}
