export type UserAgentMode = 'mobile' | 'desktop';

export const MOBILE_USER_AGENT =
  'Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36';

export const DESKTOP_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

export const DEEP_LINK_SCHEMES = [
  'tel:',
  'mailto:',
  'sms:',
  'whatsapp:',
  'fb-messenger:',
  'intent:',
] as const;

const FRAME_BLOCKED_HOSTS = [
  'google.com',
  'www.google.com',
  'youtube.com',
  'm.youtube.com',
  'www.youtube.com',
  'facebook.com',
  'm.facebook.com',
  'www.facebook.com',
  'messenger.com',
  'www.messenger.com',
  'web.whatsapp.com',
  'whatsapp.com',
  'x.com',
  'twitter.com',
  'instagram.com',
  'github.com',
];

const DOMAIN_REGEX = /^([\w-]+\.)+[a-z]{2,}(:\d+)?(\/.*)?$/i;

export function isExternalDeepLink(raw: string): boolean {
  const lower = raw.trim().toLowerCase();
  return DEEP_LINK_SCHEMES.some((scheme) => lower.startsWith(scheme));
}

export function buildDestinationUrl(rawInput: string): string {
  const input = rawInput.trim();
  if (!input) return '';

  if (isExternalDeepLink(input)) {
    return input;
  }

  const hasHttp = /^https?:\/\//i.test(input);
  if (hasHttp) {
    return input;
  }

  if (DOMAIN_REGEX.test(input)) {
    return `https://${input}`;
  }

  return `https://www.google.com/search?q=${encodeURIComponent(input)}`;
}

export function extractHostname(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    return parsed.hostname.replace(/^www\./i, '');
  } catch {
    return rawUrl.trim() || 'Unknown';
  }
}

export function getRecommendedUserAgent(rawUrl: string): UserAgentMode {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    if (host.includes('web.whatsapp.com')) {
      return 'desktop';
    }
    return 'mobile';
  } catch {
    return rawUrl.toLowerCase().includes('web.whatsapp.com') ? 'desktop' : 'mobile';
  }
}

export function isLikelyFrameBlocked(rawUrl: string): boolean {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    return FRAME_BLOCKED_HOSTS.some(
      (blocked) => host === blocked || host.endsWith(`.${blocked}`)
    );
  } catch {
    return false;
  }
}

export function getEmbedFriendlyUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    // YouTube watch/shorts/youtu.be videos play directly inside Alosh Web via privacy-enhanced embed
    const ytEmbed = extractYouTubeEmbedUrl(rawUrl);
    if (ytEmbed) return ytEmbed;
    // Wikipedia works cleanly in embedded preview on mobile and desktop
    if (parsed.hostname === 'www.wikipedia.org' && (parsed.pathname === '/' || parsed.pathname === '')) {
      return 'https://en.m.wikipedia.org/wiki/Main_Page';
    }
    return rawUrl;
  } catch {
    return rawUrl;
  }
}

export function extractYouTubeEmbedUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase().replace(/^(www|m)\./, '');
    let videoId: string | null = null;
    if (host === 'youtu.be') {
      videoId = parsed.pathname.slice(1).split('/')[0] || null;
    } else if (host === 'youtube.com') {
      if (parsed.pathname === '/watch') {
        videoId = parsed.searchParams.get('v');
      } else if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.slice('/shorts/'.length).split('/')[0] || null;
      } else if (parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.slice('/embed/'.length).split('/')[0] || null;
      }
    }
    if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      return `https://www.youtube-nocookie.com/embed/${videoId}`;
    }
    return null;
  } catch {
    return null;
  }
}

export function isSearchQuery(rawInput: string): boolean {
  const input = rawInput.trim();
  if (!input) return false;
  if (isExternalDeepLink(input)) return false;
  if (/^https?:\/\//i.test(input)) return false;
  if (DOMAIN_REGEX.test(input)) return false;
  return true;
}

export function buildDirectSearchLinks(query: string): {
  google: string;
  brave: string;
  youtube: string;
  duckduckgo: string;
} {
  const encoded = encodeURIComponent(query.trim());
  return {
    google: `https://www.google.com/search?q=${encoded}`,
    brave: `https://search.brave.com/search?q=${encoded}`,
    youtube: `https://m.youtube.com/results?search_query=${encoded}`,
    duckduckgo: `https://duckduckgo.com/?q=${encoded}`,
  };
}

export function isAndroidWebView(
  userAgent?: string,
  hasAndroidBridge?: boolean
): boolean {
  if (hasAndroidBridge) return true;
  const ua =
    userAgent ??
    (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  if (/AloshWebAndroid/i.test(ua)) return true;
  if (typeof window !== 'undefined' && 'Android' in window) return true;
  return false;
}

export interface ShortcutValidationResult {
  valid: boolean;
  titleError?: string;
  urlError?: string;
  normalizedUrl?: string;
}

export function validateShortcutInput(title: string, rawUrl: string): ShortcutValidationResult {
  const cleanTitle = title.trim();
  const cleanUrl = rawUrl.trim();

  let titleError: string | undefined;
  let urlError: string | undefined;

  if (!cleanTitle) {
    titleError = 'Enter a shortcut name.';
  } else if (cleanTitle.length > 28) {
    titleError = 'Keep the name under 28 characters.';
  }

  let normalizedUrl: string | undefined;
  if (!cleanUrl) {
    urlError = 'Enter a website URL or domain.';
  } else if (isExternalDeepLink(cleanUrl)) {
    normalizedUrl = cleanUrl;
  } else {
    const candidate = /^https?:\/\//i.test(cleanUrl) ? cleanUrl : `https://${cleanUrl}`;
    if (!/^https?:\/\//i.test(cleanUrl) && !DOMAIN_REGEX.test(cleanUrl)) {
      urlError = 'Enter a valid domain like bbc.com or https://example.com.';
    } else {
      try {
        const parsed = new URL(candidate);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          urlError = 'Only http and https URLs are supported.';
        } else {
          normalizedUrl = parsed.toString();
        }
      } catch {
        urlError = 'Enter a valid website address.';
      }
    }
  }

  return {
    valid: !titleError && !urlError,
    titleError,
    urlError,
    normalizedUrl,
  };
}

export function sanitizePhoneInput(raw: string): string {
  return raw.replace(/[^\d+*#]/g, '').slice(0, 20);
}

export function buildSosMessage(
  note: string,
  coords?: { latitude: number; longitude: number } | null
): string {
  const base = note.trim() || 'Emergency! I need help right away. Sent from Alosh Web.';
  if (!coords) {
    return base;
  }
  const lat = coords.latitude.toFixed(5);
  const lng = coords.longitude.toFixed(5);
  return `${base} My location: https://maps.google.com/?q=${lat},${lng}`;
}

export function deriveTitleFromUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname.includes('google.com') && parsed.pathname === '/search') {
      const q = parsed.searchParams.get('q');
      if (q) return `Search: ${q}`;
    }
    const host = parsed.hostname.replace(/^(www|m)\./i, '');
    const segment = host.split('.')[0] || host;
    return segment.charAt(0).toUpperCase() + segment.slice(1);
  } catch {
    return rawUrl;
  }
}

export function formatTimestamp(timestamp: number, now: number = Date.now()): string {
  const diffSeconds = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (diffSeconds < 60) return 'Just now';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  return `${diffDays}d ago`;
}
