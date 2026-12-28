import { buildDestinationUrl } from './browser';

export interface PrivacySettings {
  privateSession: boolean;
  forceHttps: boolean;
  stripTrackers: boolean;
  safeLinkGuard: boolean;
}

export const DEFAULT_PRIVACY_SETTINGS: PrivacySettings = {
  privateSession: false,
  forceHttps: true,
  stripTrackers: true,
  safeLinkGuard: true,
};

export type SecurityLevel = 'safe' | 'caution' | 'blocked';

export interface SecurityAssessment {
  level: SecurityLevel;
  scheme: 'https' | 'http' | 'other';
  reasons: string[];
}

export interface PreparedNavigation {
  blocked: boolean;
  url: string;
  upgradedHttps: boolean;
  removedTrackers: string[];
  security: SecurityAssessment;
}

const BLOCKED_SCHEMES = ['javascript:', 'vbscript:', 'data:', 'file:', 'blob:'];

const TRACKER_PARAM_EXACT = new Set([
  'fbclid',
  'gclid',
  'dclid',
  'msclkid',
  'igshid',
  'mc_cid',
  'mc_eid',
  'yclid',
  'ref_src',
  'ref_url',
  'mkt_tok',
  'oly_anon_id',
  'oly_enc_id',
  '_hsenc',
  '_hsmi',
  'si',
]);

const PROTECTED_BRANDS: { name: string; officialHosts: string[]; spoofRegex: RegExp }[] = [
  {
    name: 'Facebook',
    officialHosts: ['facebook.com', 'fb.com', 'fb.watch', 'fb.me'],
    spoofRegex: /(faceb[0o]{2}k|facebok|f4cebook|fb-login|facebook-?(login|verify|secure|security|account|support))/i,
  },
  {
    name: 'Messenger',
    officialHosts: ['messenger.com', 'm.me'],
    spoofRegex: /(messeng[3e]r-?(login|verify|secure)|m3ssenger)/i,
  },
  {
    name: 'WhatsApp',
    officialHosts: ['whatsapp.com', 'whatsapp.net', 'wa.me'],
    spoofRegex: /(whats?ap+p?-?(login|verify|secure|update|web-login)|whatsap[^.]*\.(?!com$))/i,
  },
  {
    name: 'YouTube',
    officialHosts: ['youtube.com', 'youtu.be', 'youtube-nocookie.com'],
    spoofRegex: /(y[0o]utube-?(login|verify|secure|gift)|y0utube|youtbe)/i,
  },
  {
    name: 'Google',
    officialHosts: ['google.com', 'goo.gl', 'accounts.google.com'],
    spoofRegex: /(g[0o]{2}gle-?(login|verify|secure|account)|g00gle)/i,
  },
  {
    name: 'Instagram',
    officialHosts: ['instagram.com', 'instagr.am'],
    spoofRegex: /(instagr[a4]m-?(login|verify|secure)|1nstagram)/i,
  },
];

function isLocalHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '::1' ||
    lower === '[::1]'
  );
}

function isOfficialHost(hostname: string, officialHosts: string[]): boolean {
  const clean = hostname.toLowerCase().replace(/^www\./, '');
  return officialHosts.some((d) => clean === d || clean.endsWith(`.${d}`));
}

export function isDangerousScheme(rawInput: string): boolean {
  const trimmed = rawInput.trim().toLowerCase().replace(/[\u0000-\u001F\s]+/g, '');
  return BLOCKED_SCHEMES.some((scheme) => trimmed.startsWith(scheme));
}

export function upgradeToHttps(rawUrl: string): { url: string; upgraded: boolean } {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'http:' && !isLocalHostname(parsed.hostname)) {
      parsed.protocol = 'https:';
      return { url: parsed.toString(), upgraded: true };
    }
    return { url: rawUrl, upgraded: false };
  } catch {
    return { url: rawUrl, upgraded: false };
  }
}

export function stripTrackingParams(rawUrl: string): {
  url: string;
  removedCount: number;
  removedParams: string[];
} {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { url: rawUrl, removedCount: 0, removedParams: [] };
    }

    const removedParams: string[] = [];
    const keysToDelete: string[] = [];

    parsed.searchParams.forEach((_val, key) => {
      const lower = key.toLowerCase();
      if (lower.startsWith('utm_') || TRACKER_PARAM_EXACT.has(lower)) {
        keysToDelete.push(key);
      }
    });

    for (const key of keysToDelete) {
      if (parsed.searchParams.has(key)) {
        parsed.searchParams.delete(key);
        removedParams.push(key);
      }
    }

    return {
      url: parsed.toString(),
      removedCount: removedParams.length,
      removedParams,
    };
  } catch {
    return { url: rawUrl, removedCount: 0, removedParams: [] };
  }
}

export function assessUrlSecurity(rawUrl: string): SecurityAssessment {
  if (isDangerousScheme(rawUrl)) {
    return {
      level: 'blocked',
      scheme: 'other',
      reasons: ['Unsafe script or local-file link was blocked to protect your device.'],
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return {
      level: 'blocked',
      scheme: 'other',
      reasons: ['This link format is invalid or malformed.'],
    };
  }

  const reasons: string[] = [];
  const scheme: 'https' | 'http' | 'other' =
    parsed.protocol === 'https:'
      ? 'https'
      : parsed.protocol === 'http:'
        ? 'http'
        : 'other';

  const hostname = parsed.hostname.toLowerCase();

  if (parsed.username || parsed.password || rawUrl.includes('@') && rawUrl.indexOf('@') < rawUrl.indexOf(hostname) + hostname.length + 1) {
    if (parsed.username || parsed.password) {
      reasons.push('Contains an embedded "@" login trick that can disguise the real website.');
    }
  }

  if (hostname.includes('xn--')) {
    reasons.push('Uses internationalized punycode characters that can imitate trusted domains.');
  }

  const isIpv4 = /^(?:\d{1,3}\.){3}\d{1,3}$/.test(hostname);
  if (isIpv4 && !isLocalHostname(hostname)) {
    reasons.push('Points directly to a raw IP address instead of a verified website name.');
  }

  for (const brand of PROTECTED_BRANDS) {
    if (isOfficialHost(hostname, brand.officialHosts)) continue;
    if (brand.spoofRegex.test(hostname)) {
      reasons.push(`Looks similar to ${brand.name} but is not the official ${brand.officialHosts[0]} domain.`);
      break;
    }
  }

  if (scheme === 'http' && !isLocalHostname(hostname)) {
    reasons.push('Uses unencrypted HTTP. Avoid entering passwords or personal details here.');
  }

  if (reasons.length > 0) {
    return { level: 'caution', scheme, reasons };
  }

  return { level: 'safe', scheme, reasons: [] };
}

export function prepareSafeNavigation(
  rawInput: string,
  settings: PrivacySettings
): PreparedNavigation {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      blocked: true,
      url: '',
      upgradedHttps: false,
      removedTrackers: [],
      security: {
        level: 'blocked',
        scheme: 'other',
        reasons: ['Enter a URL or search query.'],
      },
    };
  }

  if (isDangerousScheme(trimmed)) {
    return {
      blocked: true,
      url: '',
      upgradedHttps: false,
      removedTrackers: [],
      security: {
        level: 'blocked',
        scheme: 'other',
        reasons: ['Unsafe script or local-file link was blocked to protect your device.'],
      },
    };
  }

  let target = buildDestinationUrl(trimmed);
  let upgradedHttps = false;
  let removedTrackers: string[] = [];

  if (settings.forceHttps) {
    const up = upgradeToHttps(target);
    target = up.url;
    upgradedHttps = up.upgraded;
  }

  if (settings.stripTrackers) {
    const stripped = stripTrackingParams(target);
    target = stripped.url;
    removedTrackers = stripped.removedParams;
  }

  const assessment = assessUrlSecurity(target);
  const security =
    !settings.safeLinkGuard && assessment.level === 'caution'
      ? { ...assessment, level: 'safe' as const }
      : assessment;

  return {
    blocked: security.level === 'blocked',
    url: target,
    upgradedHttps,
    removedTrackers,
    security,
  };
}
