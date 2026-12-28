import { extractHostname, getRecommendedUserAgent, type UserAgentMode } from './browser';
import type { SecurityAssessment } from './security';

export interface BrowserTabEntry {
  url: string;
  title: string;
  security: SecurityAssessment;
  removedTrackersCount: number;
  upgradedHttps: boolean;
  isPrivateLaunch: boolean;
  warningDismissed?: boolean;
}

export interface BrowserTab {
  id: string;
  navStack: BrowserTabEntry[];
  navIndex: number;
  activeSearchQuery: string | null;
  urlInput: string;
  forceEmbed: boolean;
  userAgentMode: UserAgentMode;
  createdAt: number;
}

export interface TabDisplayInfo {
  title: string;
  subtitle: string;
  isDashboard: boolean;
  isSearch: boolean;
  isPrivate: boolean;
  logoUrl: string | null;
}

export function createEmptyTab(
  id: string,
  defaultViewMode: UserAgentMode = 'mobile',
  createdAt: number = Date.now()
): BrowserTab {
  return {
    id,
    navStack: [],
    navIndex: -1,
    activeSearchQuery: null,
    urlInput: '',
    forceEmbed: false,
    userAgentMode: defaultViewMode,
    createdAt,
  };
}

export function getActiveTab(tabs: BrowserTab[], activeTabId: string): BrowserTab {
  return tabs.find((tab) => tab.id === activeTabId) || tabs[0];
}

export function updateTabById(
  tabs: BrowserTab[],
  id: string,
  updater: (tab: BrowserTab) => BrowserTab
): BrowserTab[] {
  return tabs.map((tab) => (tab.id === id ? updater(tab) : tab));
}

export function getTabCurrentEntry(tab: BrowserTab): BrowserTabEntry | null {
  return tab.navIndex >= 0 && tab.navIndex < tab.navStack.length
    ? tab.navStack[tab.navIndex]
    : null;
}

export function getTabDisplayInfo(tab: BrowserTab): TabDisplayInfo {
  const entry = getTabCurrentEntry(tab);
  if (entry) {
    if (entry.isPrivateLaunch) {
      return {
        title: 'Private Page',
        subtitle: 'Hidden from history',
        isDashboard: false,
        isSearch: false,
        isPrivate: true,
        logoUrl: null,
      };
    }
    return {
      title: entry.title,
      subtitle: extractHostname(entry.url),
      isDashboard: false,
      isSearch: false,
      isPrivate: false,
      logoUrl: entry.url,
    };
  }

  if (tab.activeSearchQuery) {
    return {
      title: tab.activeSearchQuery,
      subtitle: 'Search results',
      isDashboard: false,
      isSearch: true,
      isPrivate: false,
      logoUrl: null,
    };
  }

  return {
    title: 'New Tab',
    subtitle: 'Alosh132 Gallery',
    isDashboard: true,
    isSearch: false,
    isPrivate: false,
    logoUrl: null,
  };
}

export function navigateTabToEntry(
  tab: BrowserTab,
  entry: BrowserTabEntry,
  defaultViewMode: UserAgentMode
): BrowserTab {
  const truncated = tab.navStack.slice(0, tab.navIndex + 1);
  const nextStack = [...truncated, entry];
  const recommendedUa = entry.url.toLowerCase().includes('web.whatsapp.com')
    ? getRecommendedUserAgent(entry.url)
    : defaultViewMode;

  return {
    ...tab,
    navStack: nextStack,
    navIndex: nextStack.length - 1,
    activeSearchQuery: null,
    urlInput: entry.isPrivateLaunch ? '' : entry.url,
    forceEmbed: false,
    userAgentMode: recommendedUa,
  };
}

export function resetTabToHome(
  tab: BrowserTab,
  defaultViewMode: UserAgentMode
): BrowserTab {
  return {
    ...tab,
    navIndex: -1,
    activeSearchQuery: null,
    urlInput: '',
    forceEmbed: false,
    userAgentMode: defaultViewMode,
  };
}

export function stepTabBack(
  tab: BrowserTab,
  defaultViewMode: UserAgentMode
): BrowserTab {
  if (tab.activeSearchQuery && tab.navIndex < 0) {
    return resetTabToHome(tab, defaultViewMode);
  }
  if (tab.navIndex > 0) {
    const nextIndex = tab.navIndex - 1;
    const entry = tab.navStack[nextIndex];
    const recommendedUa = entry.url.toLowerCase().includes('web.whatsapp.com')
      ? getRecommendedUserAgent(entry.url)
      : defaultViewMode;
    return {
      ...tab,
      navIndex: nextIndex,
      activeSearchQuery: null,
      urlInput: entry.isPrivateLaunch ? '' : entry.url,
      forceEmbed: false,
      userAgentMode: recommendedUa,
    };
  }
  if (tab.navIndex === 0) {
    return resetTabToHome(tab, defaultViewMode);
  }
  return tab;
}

export function stepTabForward(
  tab: BrowserTab,
  defaultViewMode: UserAgentMode
): BrowserTab {
  if (tab.navIndex < tab.navStack.length - 1) {
    const nextIndex = tab.navIndex + 1;
    const entry = tab.navStack[nextIndex];
    const recommendedUa = entry.url.toLowerCase().includes('web.whatsapp.com')
      ? getRecommendedUserAgent(entry.url)
      : defaultViewMode;
    return {
      ...tab,
      navIndex: nextIndex,
      activeSearchQuery: null,
      urlInput: entry.isPrivateLaunch ? '' : entry.url,
      forceEmbed: false,
      userAgentMode: recommendedUa,
    };
  }
  return tab;
}

export function closeTabById(
  tabs: BrowserTab[],
  activeTabId: string,
  idToClose: string,
  fallbackId: string,
  defaultViewMode: UserAgentMode = 'mobile'
): { tabs: BrowserTab[]; activeTabId: string } {
  if (tabs.length <= 1) {
    const fresh = createEmptyTab(fallbackId, defaultViewMode);
    return { tabs: [fresh], activeTabId: fresh.id };
  }

  const closeIdx = tabs.findIndex((t) => t.id === idToClose);
  if (closeIdx === -1) {
    return { tabs, activeTabId };
  }

  const nextTabs = tabs.filter((t) => t.id !== idToClose);
  if (activeTabId !== idToClose) {
    return { tabs: nextTabs, activeTabId };
  }

  const nextActiveIdx = Math.min(closeIdx, nextTabs.length - 1);
  return { tabs: nextTabs, activeTabId: nextTabs[nextActiveIdx].id };
}

export interface AloshHistoryState {
  aloshWeb: true;
  tabId: string;
  navIndex: number;
  searchQuery: string | null;
}

export function createAloshHistoryState(
  tabId: string,
  navIndex: number,
  searchQuery: string | null = null
): AloshHistoryState {
  return {
    aloshWeb: true,
    tabId,
    navIndex,
    searchQuery,
  };
}

export function parseAloshHistoryState(raw: unknown): AloshHistoryState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (obj.aloshWeb !== true) return null;
  if (typeof obj.tabId !== 'string' || !obj.tabId) return null;
  if (typeof obj.navIndex !== 'number' || !Number.isInteger(obj.navIndex)) return null;
  if (obj.searchQuery !== null && typeof obj.searchQuery !== 'string') return null;
  return {
    aloshWeb: true,
    tabId: obj.tabId,
    navIndex: obj.navIndex,
    searchQuery: obj.searchQuery,
  };
}

export function syncTabToNavIndex(
  tab: BrowserTab,
  targetNavIndex: number,
  searchQuery: string | null,
  defaultViewMode: UserAgentMode
): BrowserTab {
  if (targetNavIndex < 0) {
    if (searchQuery) {
      return {
        ...tab,
        navIndex: -1,
        activeSearchQuery: searchQuery,
        urlInput: searchQuery,
        forceEmbed: false,
      };
    }
    return resetTabToHome(tab, defaultViewMode);
  }

  const clamped = Math.min(targetNavIndex, tab.navStack.length - 1);
  if (clamped < 0) {
    return resetTabToHome(tab, defaultViewMode);
  }
  const entry = tab.navStack[clamped];
  const recommendedUa = entry.url.toLowerCase().includes('web.whatsapp.com')
    ? getRecommendedUserAgent(entry.url)
    : defaultViewMode;

  return {
    ...tab,
    navIndex: clamped,
    activeSearchQuery: null,
    urlInput: entry.isPrivateLaunch ? '' : entry.url,
    forceEmbed: false,
    userAgentMode: recommendedUa,
  };
}
