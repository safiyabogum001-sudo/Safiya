const CANONICAL_ICON_HOSTS: Record<string, string> = {
  'm.facebook.com': 'facebook.com',
  'web.facebook.com': 'facebook.com',
  'mbasic.facebook.com': 'facebook.com',
  'm.youtube.com': 'youtube.com',
  'youtu.be': 'youtube.com',
  'web.whatsapp.com': 'whatsapp.com',
  'wa.me': 'whatsapp.com',
  'm.me': 'messenger.com',
  'm.instagram.com': 'instagram.com',
  'en.m.wikipedia.org': 'wikipedia.org',
};

function isLocalOrIp(host: string): boolean {
  const lower = host.toLowerCase();
  if (lower === 'localhost' || lower === '127.0.0.1' || lower === '::1' || lower === '[::1]') {
    return true;
  }
  return /^(?:\d{1,3}\.){3}\d{1,3}$/.test(lower);
}

export function getCanonicalLogoDomain(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    const lowerHost = parsed.hostname.toLowerCase();
    if (!lowerHost || isLocalOrIp(lowerHost) || !lowerHost.includes('.')) {
      return null;
    }
    if (CANONICAL_ICON_HOSTS[lowerHost]) {
      return CANONICAL_ICON_HOSTS[lowerHost];
    }
    return lowerHost.replace(/^www\./, '');
  } catch {
    return null;
  }
}

export function getSiteLogoUrl(rawUrl: string, size: number = 128): string | null {
  const domain = getCanonicalLogoDomain(rawUrl);
  if (!domain) return null;
  const safeSize = Math.max(32, Math.min(256, Math.round(size)));
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=${safeSize}`;
}
