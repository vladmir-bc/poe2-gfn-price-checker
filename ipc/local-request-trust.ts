export type LocalRequestHeaders = Record<
  string,
  string | string[] | undefined
>;

const TRUSTED_FETCH_SITES = new Set(["same-origin", "same-site", "none"]);

/**
 * Prevents regular browser pages and DNS-rebinding hosts from using the local
 * renderer server as a proxy into the app's authenticated Electron session.
 */
export function isTrustedLocalRequest(headers: LocalRequestHeaders) {
  const host = firstHeader(headers.host);
  if (!host || !isLoopbackAuthority(host)) return false;

  const fetchSite = firstHeader(headers["sec-fetch-site"]);
  if (fetchSite && !TRUSTED_FETCH_SITES.has(fetchSite.toLowerCase())) {
    return false;
  }

  const origin = firstHeader(headers.origin);
  if (!origin) return true;

  try {
    const parsed = new URL(origin);
    return parsed.protocol === "http:" && isLoopbackHostname(parsed.hostname);
  } catch {
    return false;
  }
}

function firstHeader(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function isLoopbackAuthority(authority: string) {
  try {
    return isLoopbackHostname(new URL(`http://${authority}`).hostname);
  } catch {
    return false;
  }
}

function isLoopbackHostname(hostname: string) {
  const normalized = hostname.toLowerCase();
  return (
    normalized === "localhost" ||
    normalized === "127.0.0.1" ||
    normalized === "::1" ||
    normalized === "[::1]"
  );
}
