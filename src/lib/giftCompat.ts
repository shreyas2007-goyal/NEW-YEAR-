/**
 * Extracts personalization name from optional URL parameters:
 * - ?to=Name (simple greeting preview)
 * - ?gift=<base64> (compatible with the reference site's { t: receiverName } shape,
 *   reading ONLY the display greeting name; private letters ALWAYS use opaque /l/:token!)
 */
export function extractGreetingNameFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);

  const directTo = params.get('to');
  if (directTo && directTo.trim().length > 0 && directTo.trim().length <= 40) {
    return directTo.trim();
  }

  const gift = params.get('gift');
  if (gift) {
    try {
      const normalized = gift.replace(/-/g, '+').replace(/_/g, '/');
      const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=');
      const binary = atob(padded);
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      const decoded = new TextDecoder().decode(bytes);
      const parsed = JSON.parse(decoded) as { t?: unknown };
      if (typeof parsed.t === 'string' && parsed.t.trim().length > 0 && parsed.t.trim().length <= 40) {
        return parsed.t.trim();
      }
    } catch {
      return null;
    }
  }

  return null;
}

/**
 * Extracts a private opaque letter token from either `/l/:token` or `/?letter=:token`.
 */
export function extractLetterTokenFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const match = window.location.pathname.match(/^\/l\/([A-Za-z0-9_-]{12,64})\/?$/);
  if (match) return match[1];
  const params = new URLSearchParams(window.location.search);
  const queryToken = params.get('letter');
  if (queryToken && /^[A-Za-z0-9_-]{12,64}$/.test(queryToken)) {
    return queryToken;
  }
  return null;
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
