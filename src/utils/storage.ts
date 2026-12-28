import { DEFAULT_PRIVACY_SETTINGS, type PrivacySettings } from './security';

export interface ShortcutItem {
  id: string;
  label: string;
  url: string;
  glyph: string;
  isDefault?: boolean;
  note?: string;
}

export interface HistoryItem {
  id: string;
  title: string;
  url: string;
  visitedAt: number;
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  savedAt: number;
}

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
}

export type ThemeMode = 'light' | 'dark';

export type ThemePreset = 'sky' | 'purple' | 'teal' | 'emerald';

export interface ThemePresetOption {
  id: ThemePreset;
  name: string;
  nameBn: string;
  desc: string;
  primaryColor: string;
  secondaryColor: string;
}

export const THEME_PRESET_OPTIONS: ThemePresetOption[] = [
  {
    id: 'sky',
    name: 'Alosh Sky (Default)',
    nameBn: 'আলোশ স্কাই (ডিফল্ট)',
    desc: 'Soft-UI sky blue classic theme',
    primaryColor: '#55b9f3',
    secondaryColor: '#082947',
  },
  {
    id: 'purple',
    name: 'Essentials Purple Neon',
    nameBn: 'এসেনশিয়ালস পার্পল নিয়ন',
    desc: 'Deep cyber purple with magenta & cyan glow',
    primaryColor: '#8b5cf6',
    secondaryColor: '#ec4899',
  },
  {
    id: 'teal',
    name: 'Way of Success (Teal)',
    nameBn: 'ওয়ে অব সাকসেস (মডার্ন টিল)',
    desc: 'Crisp modern corporate slate with bold cyan header',
    primaryColor: '#00bcd4',
    secondaryColor: '#0284c7',
  },
  {
    id: 'emerald',
    name: 'Intense Emerald Tech',
    nameBn: 'ইনটেন্স এমারেল্ড টেক',
    desc: 'Vibrant emerald & lime gradients with dark slate cards',
    primaryColor: '#10b981',
    secondaryColor: '#84cc16',
  },
];

export const DEFAULT_SHORTCUTS: ShortcutItem[] = [
  {
    id: 'google',
    label: 'Google',
    url: 'https://www.google.com',
    glyph: 'G',
    isDefault: true,
    note: 'Web search',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    url: 'https://m.youtube.com',
    glyph: 'YT',
    isDefault: true,
    note: 'Video & music',
  },
  {
    id: 'facebook',
    label: 'Facebook',
    url: 'https://m.facebook.com',
    glyph: 'f',
    isDefault: true,
    note: 'Social feed',
  },
  {
    id: 'messenger',
    label: 'Messenger',
    url: 'https://www.messenger.com',
    glyph: 'M',
    isDefault: true,
    note: 'Instant chat',
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    url: 'https://web.whatsapp.com',
    glyph: 'W',
    isDefault: true,
    note: 'Desktop mode',
  },
  {
    id: 'wikipedia',
    label: 'Wikipedia',
    url: 'https://www.wikipedia.org',
    glyph: 'Ω',
    isDefault: true,
    note: 'Reference',
  },
];

export const DEFAULT_EMERGENCY_CONTACTS: EmergencyContact[] = [
  {
    id: 'nat-999',
    name: 'National Emergency (BD)',
    phone: '999',
  },
];

const KEYS = {
  shortcuts: 'aloshweb_shortcuts_v1',
  history: 'aloshweb_history_v1',
  bookmarks: 'aloshweb_bookmarks_v1',
  contacts: 'aloshweb_sos_contacts_v1',
  theme: 'aloshweb_theme_v1',
  themePreset: 'aloshweb_theme_preset_v1',
  profileName: 'aloshweb_profile_name_v1',
  defaultViewMode: 'aloshweb_default_ua_v1',
  privacy: 'aloshweb_privacy_v1',
  directOpenMode: 'aloshweb_direct_open_v1',
};

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function loadShortcuts(): ShortcutItem[] {
  const stored = safeRead<ShortcutItem[] | null>(KEYS.shortcuts, null);
  return Array.isArray(stored) && stored.length > 0 ? stored : DEFAULT_SHORTCUTS;
}

export function saveShortcuts(items: ShortcutItem[]): void {
  safeWrite(KEYS.shortcuts, items);
}

export function loadHistory(): HistoryItem[] {
  const stored = safeRead<HistoryItem[]>(KEYS.history, []);
  return Array.isArray(stored) ? stored : [];
}

export function saveHistory(items: HistoryItem[]): void {
  safeWrite(KEYS.history, items.slice(0, 40));
}

export function loadBookmarks(): BookmarkItem[] {
  const stored = safeRead<BookmarkItem[]>(KEYS.bookmarks, []);
  return Array.isArray(stored) ? stored : [];
}

export function saveBookmarks(items: BookmarkItem[]): void {
  safeWrite(KEYS.bookmarks, items);
}

export function loadEmergencyContacts(): EmergencyContact[] {
  const stored = safeRead<EmergencyContact[] | null>(KEYS.contacts, null);
  return Array.isArray(stored) ? stored : DEFAULT_EMERGENCY_CONTACTS;
}

export function saveEmergencyContacts(items: EmergencyContact[]): void {
  safeWrite(KEYS.contacts, items);
}

export function loadTheme(): ThemeMode {
  const stored = safeRead<ThemeMode | null>(KEYS.theme, null);
  return stored === 'dark' ? 'dark' : 'light';
}

export function saveTheme(theme: ThemeMode): void {
  safeWrite(KEYS.theme, theme);
}

export function loadThemePreset(): ThemePreset {
  const stored = safeRead<string | null>(KEYS.themePreset, null);
  if (stored === 'purple' || stored === 'teal' || stored === 'emerald') {
    return stored;
  }
  return 'sky';
}

export function saveThemePreset(preset: ThemePreset): void {
  safeWrite(KEYS.themePreset, preset);
}

export function loadProfileName(): string {
  const stored = safeRead<string>(KEYS.profileName, '');
  return typeof stored === 'string' ? stored : '';
}

export function saveProfileName(name: string): void {
  safeWrite(KEYS.profileName, name.trim());
}

export function loadDefaultViewMode(): 'mobile' | 'desktop' {
  const stored = safeRead<string>(KEYS.defaultViewMode, 'mobile');
  return stored === 'desktop' ? 'desktop' : 'mobile';
}

export function saveDefaultViewMode(mode: 'mobile' | 'desktop'): void {
  safeWrite(KEYS.defaultViewMode, mode);
}

export function loadPrivacySettings(): PrivacySettings {
  const stored = safeRead<Partial<PrivacySettings> | null>(KEYS.privacy, null);
  if (!stored || typeof stored !== 'object') return DEFAULT_PRIVACY_SETTINGS;
  return {
    privateSession: Boolean(stored.privateSession),
    forceHttps:
      typeof stored.forceHttps === 'boolean'
        ? stored.forceHttps
        : DEFAULT_PRIVACY_SETTINGS.forceHttps,
    stripTrackers:
      typeof stored.stripTrackers === 'boolean'
        ? stored.stripTrackers
        : DEFAULT_PRIVACY_SETTINGS.stripTrackers,
    safeLinkGuard:
      typeof stored.safeLinkGuard === 'boolean'
        ? stored.safeLinkGuard
        : DEFAULT_PRIVACY_SETTINGS.safeLinkGuard,
  };
}

export function savePrivacySettings(settings: PrivacySettings): void {
  safeWrite(KEYS.privacy, settings);
}

export function loadDirectOpenMode(): boolean {
  const stored = safeRead<boolean | null>(KEYS.directOpenMode, null);
  return stored === null ? true : Boolean(stored);
}

export function saveDirectOpenMode(enabled: boolean): void {
  safeWrite(KEYS.directOpenMode, enabled);
}
