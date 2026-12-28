import { useCallback, useEffect, useRef, useState } from 'react';
import {
  EmailAuthProvider,
  deleteUser,
  linkWithCredential,
  linkWithPopup,
  onAuthStateChanged,
  sendEmailVerification,
  signOut,
  updatePassword,
  updateProfile,
  verifyBeforeUpdateEmail,
  type User,
} from 'firebase/auth';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Clock,
  Home,
  LogOut,
  RefreshCw,
  RotateCw,
  Search,
  ShieldAlert,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { auth, googleProvider } from './firebase';
import { AuthScreen } from './components/AuthScreen';
import { TopBar, type AppTab } from './components/TopBar';
import { HomeView } from './components/HomeView';
import { BrowserViewport } from './components/BrowserViewport';
import { SearchResultsView } from './components/SearchResultsView';
import { BookmarksView } from './components/ListViews';
import { PersonalView } from './components/PersonalView';
import { AndroidKitView } from './components/AndroidKitView';
import { AddShortcutModal } from './components/ToolsModals';
import { QrConnectModal } from './components/QrConnectModal';
import { TabsModal } from './components/TabsModal';
import { SocialChannelCheckerModal } from './components/SocialChannelCheckerModal';
import { normalizeAvatarInput, ProfileSettingsModal } from './components/ProfileSettingsModal';
import { AdminPanelModal, type AdminPanelTab } from './components/AdminPanelModal';
import { LIVE_ALOSH_WEB_URL } from './utils/androidProject';
import {
  closeTabById,
  createAloshHistoryState,
  createEmptyTab,
  getActiveTab,
  getTabCurrentEntry,
  navigateTabToEntry,
  parseAloshHistoryState,
  resetTabToHome,
  stepTabBack,
  stepTabForward,
  syncTabToNavIndex,
  updateTabById,
  type BrowserTab,
} from './utils/tabs';
import {
  deriveTitleFromUrl,
  isAndroidWebView,
  isExternalDeepLink,
  isSearchQuery,
  type UserAgentMode,
} from './utils/browser';
import {
  DEFAULT_PRIVACY_SETTINGS,
  prepareSafeNavigation,
  type PrivacySettings,
} from './utils/security';
import {
  DEFAULT_SHORTCUTS,
  loadDirectOpenMode,
  loadTheme,
  loadThemePreset,
  saveDirectOpenMode,
  saveTheme,
  saveThemePreset,
  type BookmarkItem,
  type HistoryItem,
  type ShortcutItem,
  type ThemeMode,
  type ThemePreset,
} from './utils/storage';
import {
  createVaultCredentials,
  verifyAndUnlockVault,
  type VaultVerifierRecord,
} from './utils/crypto';
import { DEFAULT_ADMIN_EMAIL, isAdminAccount } from './utils/admin';
import { mapAuthErrorMessage } from './utils/authValidation';
import {
  clearAllUserDataDocs,
  clearHistoryDocs,
  createBookmarkDoc,
  createHistoryDoc,
  createShortcutDoc,
  createVaultItemDoc,
  decryptVaultDocs,
  deleteBookmarkDoc,
  deleteHistoryDoc,
  deleteShortcutDoc,
  deleteUserAccountByAdmin,
  deleteUserDirectoryEntry,
  deleteVaultItemDoc,
  ensureUserProfile,
  isTransientFirestoreError,
  loadAdminEmailSetting,
  loadAllUsersDirectory,
  loadEncryptedVaultDocs,
  loadSiteNotice,
  loadUserBookmarks,
  loadUserHistory,
  loadUserShortcuts,
  makeDocId,
  reencryptVaultWithNewPassword,
  resetShortcutsDocs,
  resetVaultCredentials,
  saveAdminEmailSetting,
  saveSiteNotice,
  saveUserApprovalPolicy,
  saveVaultVerifier,
  setUserDirectoryStatus,
  syncUserDirectoryEntry,
  updateUserPreferences,
  type DecryptedVaultItem,
  type EncryptedVaultDoc,
  type NoticeCategory,
  type SiteNoticeRecord,
  type UserDirectoryStatus,
} from './services/userData';

function makeTabId(): string {
  return makeDocId('tab');
}

const MOBILE_TABS: { id: AppTab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'bookmarks', label: 'Bookmarks', icon: Bookmark },
  { id: 'personal', label: 'Personal', icon: UserIcon },
];

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [emailVerifiedState, setEmailVerifiedState] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [workspaceOffline, setWorkspaceOffline] = useState(false);

  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [themePreset, setThemePreset] = useState<ThemePreset>(() => loadThemePreset());
  const [directOpenMode, setDirectOpenMode] = useState<boolean>(() => loadDirectOpenMode());
  const [profileName, setProfileName] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [defaultViewMode, setDefaultViewMode] = useState<UserAgentMode>('mobile');
  const [privacySettings, setPrivacySettings] = useState<PrivacySettings>(
    DEFAULT_PRIVACY_SETTINGS
  );
  const [designatedAdminEmail, setDesignatedAdminEmail] = useState<string | null>(null);
  const [accountAccessStatus, setAccountAccessStatus] = useState<UserDirectoryStatus>('active');

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [browserTabs, setBrowserTabs] = useState<BrowserTab[]>(() => [
    createEmptyTab('tab-initial', 'mobile'),
  ]);
  const [activeBrowserTabId, setActiveBrowserTabId] = useState<string>('tab-initial');
  const [tabsModalOpen, setTabsModalOpen] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);
  const [loadProgress, setLoadProgress] = useState(0);

  const [shortcuts, setShortcuts] = useState<ShortcutItem[]>(DEFAULT_SHORTCUTS);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [siteNotice, setSiteNotice] = useState<SiteNoticeRecord | null>(null);

  // Encrypted Personal Vault (key stays strictly in React memory, auto-locked on tab leave / sign-out)
  const [vaultConfigured, setVaultConfigured] = useState(false);
  const [vaultVerifier, setVaultVerifier] = useState<VaultVerifierRecord | null>(null);
  const [encryptedVaultDocs, setEncryptedVaultDocs] = useState<EncryptedVaultDoc[]>([]);
  const [vaultKey, setVaultKey] = useState<CryptoKey | null>(null);
  const [vaultItems, setVaultItems] = useState<DecryptedVaultItem[]>([]);
  const [pendingVaultUrl, setPendingVaultUrl] = useState<string | null>(null);

  const [addShortcutOpen, setAddShortcutOpen] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [showAndroidKit, setShowAndroidKit] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [adminPanelOpen, setAdminPanelOpen] = useState(false);
  const [adminPanelTab, setAdminPanelTab] = useState<AdminPanelTab>('notice');
  const [socialInspectorOpen, setSocialInspectorOpen] = useState(false);
  const [socialInspectorPlatform, setSocialInspectorPlatform] = useState<'youtube' | 'facebook' | 'tiktok'>('youtube');
  const [socialInspectorInitialQuery, setSocialInspectorInitialQuery] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const progressTimerRef = useRef<number | null>(null);
  const browserTabsRef = useRef<BrowserTab[]>(browserTabs);
  const historySupportedRef = useRef<boolean>(true);
  const pushedHistoryRef = useRef<boolean>(false);

  useEffect(() => {
    browserTabsRef.current = browserTabs;
  }, [browserTabs]);

  const currentBrowserTab = getActiveTab(browserTabs, activeBrowserTabId);
  const navStack = currentBrowserTab.navStack;
  const navIndex = currentBrowserTab.navIndex;
  const activeSearchQuery = currentBrowserTab.activeSearchQuery;
  const urlInput = currentBrowserTab.urlInput;
  const forceEmbed = currentBrowserTab.forceEmbed;
  const userAgentMode = currentBrowserTab.userAgentMode;

  const currentEntry = getTabCurrentEntry(currentBrowserTab);
  const isBrowsing = activeTab === 'home' && Boolean(currentEntry) && !showAndroidKit;
  const isHomePage = activeTab === 'home' && !currentEntry && !activeSearchQuery;
  const isDashboard = isHomePage && !showAndroidKit;
  const canGoBack = navIndex >= 0 || Boolean(activeSearchQuery);
  const canGoForward = navIndex < navStack.length - 1;

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('theme-sky', 'theme-purple', 'theme-teal', 'theme-emerald');
    root.classList.add(`theme-${themePreset}`);
    root.setAttribute('data-theme-preset', themePreset);
    saveThemePreset(themePreset);
  }, [themePreset]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (progressTimerRef.current) window.clearTimeout(progressTimerRef.current);
    };
  }, []);

  useEffect(() => {
    try {
      const existing = parseAloshHistoryState(window.history.state);
      if (!existing) {
        window.history.replaceState(
          createAloshHistoryState('tab-initial', -1, null),
          ''
        );
      }
    } catch {
      historySupportedRef.current = false;
    }
  }, []);

  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      const parsed = parseAloshHistoryState(event.state);
      if (!parsed) return;
      setShowAndroidKit(false);
      setActiveTab('home');
      const targetTabExists = browserTabsRef.current.some((t) => t.id === parsed.tabId);
      if (targetTabExists) {
        setActiveBrowserTabId(parsed.tabId);
        setBrowserTabs((prev) =>
          updateTabById(prev, parsed.tabId, (bTab) =>
            syncTabToNavIndex(bTab, parsed.navIndex, parsed.searchQuery, defaultViewMode)
          )
        );
      } else {
        setBrowserTabs((prev) =>
          updateTabById(prev, prev[0].id, (bTab) =>
            resetTabToHome(bTab, defaultViewMode)
          )
        );
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [defaultViewMode]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2800);
  }, []);

  const lockVault = useCallback(() => {
    setVaultKey(null);
    setVaultItems([]);
  }, []);

  const clearSessionState = useCallback(() => {
    setProfileName('');
    setPhotoUrl('');
    setDesignatedAdminEmail(null);
    setAccountAccessStatus('active');
    setProfileModalOpen(false);
    setAdminPanelOpen(false);
    setDefaultViewMode('mobile');
    setPrivacySettings(DEFAULT_PRIVACY_SETTINGS);
    setShortcuts(DEFAULT_SHORTCUTS);
    setHistory([]);
    setBookmarks([]);
    setSiteNotice(null);
    setVaultConfigured(false);
    setVaultVerifier(null);
    setEncryptedVaultDocs([]);
    setVaultKey(null);
    setVaultItems([]);
    setPendingVaultUrl(null);
    const freshTab = createEmptyTab('tab-initial', 'mobile');
    setBrowserTabs([freshTab]);
    setActiveBrowserTabId(freshTab.id);
    setTabsModalOpen(false);
    setWorkspaceOffline(false);
    setActiveTab('home');
  }, []);

  const loadUserWorkspace = useCallback(
    async (nextUser: User) => {
      setDataLoading(true);
      setWorkspaceOffline(false);
      try {
        const [notice, storedAdminEmail] = await Promise.all([
          loadSiteNotice(),
          loadAdminEmailSetting(),
        ]);
        setSiteNotice(notice);
        setDesignatedAdminEmail(storedAdminEmail);
        const adminFlag = isAdminAccount(nextUser.email, storedAdminEmail);

        const initialPhoto =
          nextUser.photoURL && nextUser.photoURL.startsWith('https://')
            ? nextUser.photoURL
            : '';

        const dirStatus = await syncUserDirectoryEntry(
          nextUser.uid,
          nextUser.displayName || '',
          nextUser.email || '',
          initialPhoto,
          {
            isAdmin: adminFlag,
            requireApproval: Boolean(notice?.requireApproval),
          }
        );

        if (!adminFlag && dirStatus !== 'active') {
          setAccountAccessStatus(dirStatus);
          setShortcuts(DEFAULT_SHORTCUTS);
          setBookmarks([]);
          setHistory([]);
          setEncryptedVaultDocs([]);
          lockVault();
          setWorkspaceOffline(false);
          return;
        }

        setAccountAccessStatus('active');

        const { profile } = await ensureUserProfile(
          nextUser.uid,
          nextUser.displayName || ''
        );
        const resolvedPhoto = normalizeAvatarInput(profile.photoUrl || initialPhoto);
        setProfileName(profile.profileName);
        setPhotoUrl(resolvedPhoto);
        setTheme(profile.theme);
        setDefaultViewMode(profile.defaultViewMode);
        setBrowserTabs((prev) =>
          prev.map((tab) =>
            tab.navIndex < 0 ? { ...tab, userAgentMode: profile.defaultViewMode } : tab
          )
        );
        setPrivacySettings({
          privateSession: profile.privateSession,
          forceHttps: profile.forceHttps,
          stripTrackers: profile.stripTrackers,
          safeLinkGuard: profile.safeLinkGuard,
        });
        setVaultConfigured(profile.vaultConfigured);
        setVaultVerifier(
          profile.vaultConfigured
            ? {
                salt: profile.vaultSalt,
                verifier: profile.vaultVerifier,
                iterations: profile.vaultIterations,
              }
            : null
        );
        lockVault();

        const [sc, bm, hi, vDocs] = await Promise.all([
          loadUserShortcuts(nextUser.uid),
          loadUserBookmarks(nextUser.uid),
          loadUserHistory(nextUser.uid),
          loadEncryptedVaultDocs(nextUser.uid),
        ]);
        if (profile.profileName !== (nextUser.displayName || '') || profile.photoUrl !== initialPhoto) {
          void syncUserDirectoryEntry(
            nextUser.uid,
            profile.profileName || nextUser.displayName || '',
            nextUser.email || '',
            resolvedPhoto,
            { isAdmin: adminFlag, requireApproval: Boolean(notice?.requireApproval) }
          );
        }
        setShortcuts(sc.length > 0 ? sc : DEFAULT_SHORTCUTS);
        setBookmarks(bm);
        setHistory(hi);
        setEncryptedVaultDocs(vDocs);
        setWorkspaceOffline(false);
      } catch (err) {
        if (isTransientFirestoreError(err)) {
          setWorkspaceOffline(true);
          showToast('Connection slow — tap Retry to sync your account.');
        } else {
          console.error('Failed to load user workspace:', err);
          showToast('Could not load account data right now.');
        }
      } finally {
        setDataLoading(false);
      }
    },
    [lockVault, showToast]
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setEmailVerifiedState(Boolean(nextUser?.emailVerified));
      setAuthReady(true);

      if (!nextUser) {
        clearSessionState();
        setDataLoading(false);
        return;
      }

      await loadUserWorkspace(nextUser);
    });
    return unsub;
  }, [clearSessionState, loadUserWorkspace]);

  const updateActiveBrowserTab = useCallback(
    (updater: (tab: BrowserTab) => BrowserTab) => {
      setBrowserTabs((prev) => updateTabById(prev, activeBrowserTabId, updater));
    },
    [activeBrowserTabId]
  );

  const handleSelectTab = useCallback(
    (tab: AppTab) => {
      if (activeTab === 'personal' && tab !== 'personal') {
        // Auto-lock Personal Vault whenever leaving Personal tab
        lockVault();
      }
      if (tab !== 'home') {
        updateActiveBrowserTab((bTab) => ({ ...bTab, activeSearchQuery: null }));
      }
      setShowAndroidKit(false);
      setActiveTab(tab);
      scrollToTop();
    },
    [activeTab, lockVault, scrollToTop, updateActiveBrowserTab]
  );

  const handleCreateNewTab = useCallback(() => {
    const newId = makeTabId();
    const fresh = createEmptyTab(newId, defaultViewMode);
    setBrowserTabs((prev) => [...prev, fresh]);
    setActiveBrowserTabId(newId);
    setTabsModalOpen(false);
    setShowAndroidKit(false);
    setActiveTab('home');
    scrollToTop();
  }, [defaultViewMode, scrollToTop]);

  const handleSwitchBrowserTab = useCallback(
    (tabId: string) => {
      setActiveBrowserTabId(tabId);
      setTabsModalOpen(false);
      setShowAndroidKit(false);
      setActiveTab('home');
      scrollToTop();
    },
    [scrollToTop]
  );

  const handleCloseBrowserTab = useCallback(
    (tabId: string) => {
      const next = closeTabById(
        browserTabs,
        activeBrowserTabId,
        tabId,
        makeTabId(),
        defaultViewMode
      );
      setBrowserTabs(next.tabs);
      setActiveBrowserTabId(next.activeTabId);
    },
    [activeBrowserTabId, browserTabs, defaultViewMode]
  );

  const handleCloseAllBrowserTabs = useCallback(() => {
    const fresh = createEmptyTab(makeTabId(), defaultViewMode);
    setBrowserTabs([fresh]);
    setActiveBrowserTabId(fresh.id);
    setTabsModalOpen(false);
    showToast('All tabs closed.');
  }, [defaultViewMode, showToast]);

  const runProgressBar = useCallback(() => {
    if (progressTimerRef.current) window.clearTimeout(progressTimerRef.current);
    setLoadProgress(28);
    progressTimerRef.current = window.setTimeout(() => {
      setLoadProgress(72);
      progressTimerRef.current = window.setTimeout(() => {
        setLoadProgress(100);
        progressTimerRef.current = window.setTimeout(() => {
          setLoadProgress(0);
        }, 220);
      }, 280);
    }, 160);
  }, []);

  const persistPrefs = useCallback(
    (next: {
      profileName?: string;
      photoUrl?: string;
      theme?: ThemeMode;
      defaultViewMode?: UserAgentMode;
      privacy?: PrivacySettings;
    }) => {
      if (!user) return;
      void updateUserPreferences(user.uid, {
        profileName: next.profileName ?? profileName,
        photoUrl: next.photoUrl,
        theme: next.theme ?? theme,
        defaultViewMode: next.defaultViewMode ?? defaultViewMode,
        privacy: next.privacy ?? privacySettings,
      });
    },
    [user, profileName, theme, defaultViewMode, privacySettings]
  );

  const recordHistory = useCallback(
    (url: string, title: string, isPrivateLaunch: boolean) => {
      if (privacySettings.privateSession || isPrivateLaunch || !user) return;
      const entry: HistoryItem = {
        id: makeDocId('hist'),
        title: title.slice(0, 120),
        url: url.slice(0, 1024),
        visitedAt: Date.now(),
      };
      setHistory((prev) => [entry, ...prev.filter((item) => item.url !== url)].slice(0, 40));
      void createHistoryDoc(user.uid, entry);
    },
    [privacySettings.privateSession, user]
  );

  const navigateToUrl = useCallback(
    (rawInput: string, explicitTitle?: string, opts?: { privateLaunch?: boolean }) => {
      const isPrivateLaunch = Boolean(opts?.privateLaunch);
      const trimmed = rawInput.trim();
      if (!trimmed) {
        showToast('Enter a URL or search query.');
        return;
      }

      const lowerTrimmed = trimmed.toLowerCase();
      if (
        lowerTrimmed.includes('youtube.com') ||
        lowerTrimmed.includes('youtu.be') ||
        lowerTrimmed.includes('yt stats') ||
        (lowerTrimmed.startsWith('@') && !lowerTrimmed.includes('fb'))
      ) {
        setSocialInspectorPlatform('youtube');
        setSocialInspectorInitialQuery(trimmed);
        setSocialInspectorOpen(true);
        return;
      }
      if (
        lowerTrimmed.includes('facebook.com') ||
        lowerTrimmed.includes('fb.com') ||
        lowerTrimmed.includes('fb page') ||
        lowerTrimmed.includes('facebook page')
      ) {
        setSocialInspectorPlatform('facebook');
        setSocialInspectorInitialQuery(trimmed);
        setSocialInspectorOpen(true);
        return;
      }
      if (
        lowerTrimmed.includes('tiktok.com') ||
        lowerTrimmed.includes('tiktok')
      ) {
        setSocialInspectorPlatform('tiktok');
        setSocialInspectorInitialQuery(trimmed);
        setSocialInspectorOpen(true);
        return;
      }

      if (isExternalDeepLink(trimmed)) {
        try {
          window.location.href = trimmed;
          showToast('Opening external app link...');
        } catch {
          showToast('App not found on this device.');
        }
        return;
      }

      if (isSearchQuery(trimmed) && !isPrivateLaunch) {
        if (activeTab === 'personal') {
          lockVault();
        }
        if (historySupportedRef.current) {
          try {
            window.history.pushState(
              createAloshHistoryState(activeBrowserTabId, -1, trimmed),
              ''
            );
            pushedHistoryRef.current = true;
          } catch {
            historySupportedRef.current = false;
          }
        }
        updateActiveBrowserTab((bTab) => ({
          ...bTab,
          activeSearchQuery: trimmed,
          navIndex: -1,
          forceEmbed: false,
          urlInput: trimmed,
        }));
        setShowAndroidKit(false);
        setActiveTab('home');
        scrollToTop();
        return;
      }

      const prepared = prepareSafeNavigation(trimmed, privacySettings);
      if (prepared.blocked || !prepared.url) {
        showToast(prepared.security.reasons[0] || 'Unsafe link blocked for your protection.');
        return;
      }

      const target = prepared.url;
      const resolvedTitle = explicitTitle || deriveTitleFromUrl(target);

      // Inside the native Alosh Web Android APK, load Facebook/Messenger/WhatsApp/YouTube directly in WebView
      if (isAndroidWebView() && prepared.security.level === 'safe') {
        if (!isPrivateLaunch) {
          recordHistory(target, resolvedTitle, false);
        }
        window.location.href = target;
        return;
      }

      // Leaving Personal tab to view a site locks the vault immediately
      if (activeTab === 'personal') {
        lockVault();
      }

      const nextNavIndex = currentBrowserTab.navIndex + 1;
      if (historySupportedRef.current) {
        try {
          window.history.pushState(
            createAloshHistoryState(activeBrowserTabId, nextNavIndex, null),
            ''
          );
          pushedHistoryRef.current = true;
        } catch {
          historySupportedRef.current = false;
        }
      }

      setShowAndroidKit(false);
      setActiveTab('home');
      updateActiveBrowserTab((bTab) =>
        navigateTabToEntry(
          bTab,
          {
            url: target,
            title: resolvedTitle,
            security: prepared.security,
            removedTrackersCount: prepared.removedTrackers.length,
            upgradedHttps: prepared.upgradedHttps,
            isPrivateLaunch,
            warningDismissed: false,
          },
          defaultViewMode
        )
      );
      scrollToTop();

      if (prepared.security.level === 'safe' && !isPrivateLaunch) {
        recordHistory(target, resolvedTitle, false);
      }

      if (prepared.removedTrackers.length > 0 && prepared.upgradedHttps) {
        showToast(
          `Upgraded to HTTPS & stripped ${prepared.removedTrackers.length} tracker${
            prepared.removedTrackers.length === 1 ? '' : 's'
          }.`
        );
      } else if (prepared.removedTrackers.length > 0) {
        showToast(
          `Stripped ${prepared.removedTrackers.length} tracking parameter${
            prepared.removedTrackers.length === 1 ? '' : 's'
          }.`
        );
      } else if (prepared.upgradedHttps) {
        showToast('Automatically upgraded connection to HTTPS.');
      }

      runProgressBar();
    },
    [
      activeBrowserTabId,
      activeTab,
      currentBrowserTab.navIndex,
      defaultViewMode,
      lockVault,
      privacySettings,
      recordHistory,
      runProgressBar,
      scrollToTop,
      showToast,
      updateActiveBrowserTab,
    ]
  );

  const handleGoHome = () => {
    if (activeTab === 'personal') {
      lockVault();
    }
    if (historySupportedRef.current && (isBrowsing || activeSearchQuery)) {
      try {
        window.history.pushState(
          createAloshHistoryState(activeBrowserTabId, -1, null),
          ''
        );
        pushedHistoryRef.current = true;
      } catch {
        historySupportedRef.current = false;
      }
    }
    setShowAndroidKit(false);
    setActiveTab('home');
    updateActiveBrowserTab((bTab) => resetTabToHome(bTab, defaultViewMode));
    scrollToTop();
  };

  const handleOpenAndroidKit = useCallback(() => {
    if (activeTab === 'personal') {
      lockVault();
    }
    setShowAndroidKit(true);
    scrollToTop();
  }, [activeTab, lockVault, scrollToTop]);

  const handleBack = () => {
    if (showAndroidKit) {
      setShowAndroidKit(false);
      scrollToTop();
      return;
    }
    if (historySupportedRef.current && pushedHistoryRef.current && (isBrowsing || activeSearchQuery)) {
      // Let the browser step back one single page inside the iframe first;
      // once back at the entry page, popstate syncs navIndex down by one step.
      window.history.back();
      return;
    }
    updateActiveBrowserTab((bTab) => stepTabBack(bTab, defaultViewMode));
    setActiveTab('home');
    scrollToTop();
  };

  const handleForward = () => {
    if (historySupportedRef.current && pushedHistoryRef.current && canGoForward) {
      window.history.forward();
      return;
    }
    updateActiveBrowserTab((bTab) => stepTabForward(bTab, defaultViewMode));
    setActiveTab('home');
    scrollToTop();
  };

  const handleReload = () => {
    if (activeSearchQuery && !currentEntry) {
      showToast('Search results refreshed.');
      return;
    }
    if (!currentEntry) {
      showToast('Alosh Web start page refreshed.');
      return;
    }
    setReloadToken((t) => t + 1);
    runProgressBar();
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigateToUrl(urlInput);
  };

  const handleDismissWarning = () => {
    if (navIndex < 0) return;
    updateActiveBrowserTab((bTab) => ({
      ...bTab,
      navStack: bTab.navStack.map((entry, idx) =>
        idx === bTab.navIndex ? { ...entry, warningDismissed: true } : entry
      ),
    }));
  };

  const handleAddShortcut = (label: string, normalizedUrl: string) => {
    if (!user) return;
    const newItem: ShortcutItem = {
      id: makeDocId('sc'),
      label: label.slice(0, 40),
      url: normalizedUrl.slice(0, 1024),
      glyph: label.charAt(0).toUpperCase() || 'S',
      isDefault: false,
    };
    const nextOrder = shortcuts.length;
    setShortcuts((prev) => [...prev, newItem]);
    void createShortcutDoc(user.uid, newItem, nextOrder);
    showToast(`Added shortcut "${newItem.label}" with original logo.`);
  };

  const handleDeleteShortcut = (id: string) => {
    if (!user) return;
    setShortcuts((prev) => prev.filter((item) => item.id !== id));
    void deleteShortcutDoc(user.uid, id);
    showToast('Shortcut removed.');
  };

  const handleResetShortcuts = () => {
    if (!user) return;
    const oldIds = shortcuts.map((s) => s.id);
    setShortcuts(DEFAULT_SHORTCUTS);
    void resetShortcutsDocs(user.uid, oldIds);
    showToast('Default Alosh Web shortcuts restored.');
  };

  const isCurrentBookmarked = currentEntry
    ? bookmarks.some((b) => b.url === currentEntry.url)
    : false;

  const handleAddBookmarkByLink = (rawInput: string): string | null => {
    if (!user) return 'Please sign in first.';
    const trimmed = rawInput.trim();
    if (!trimmed) return 'Paste a website or app link.';
    const prepared = prepareSafeNavigation(trimmed, privacySettings);
    if (prepared.blocked || !prepared.url) {
      return prepared.security.reasons[0] || 'Enter a valid safe link.';
    }
    if (bookmarks.some((b) => b.url === prepared.url)) {
      return 'This link is already in your Bookmarks.';
    }
    const next: BookmarkItem = {
      id: makeDocId('bm'),
      title: deriveTitleFromUrl(prepared.url).slice(0, 80),
      url: prepared.url.slice(0, 1024),
      savedAt: Date.now(),
    };
    setBookmarks((prev) => [next, ...prev]);
    void createBookmarkDoc(user.uid, next);
    showToast(`Added "${next.title}" to Bookmarks.`);
    return null;
  };

  const handleToggleBookmark = () => {
    if (!currentEntry || !user) return;
    if (isCurrentBookmarked) {
      const existing = bookmarks.find((b) => b.url === currentEntry.url);
      setBookmarks((prev) => prev.filter((b) => b.url !== currentEntry.url));
      if (existing) void deleteBookmarkDoc(user.uid, existing.id);
      showToast('Removed from Bookmarks.');
    } else {
      const next: BookmarkItem = {
        id: makeDocId('bm'),
        title: currentEntry.title.slice(0, 80),
        url: currentEntry.url.slice(0, 1024),
        savedAt: Date.now(),
      };
      setBookmarks((prev) => [next, ...prev]);
      void createBookmarkDoc(user.uid, next);
      showToast(`Saved "${currentEntry.title}" to Bookmarks only.`);
    }
  };

  const handleSaveCurrentToPersonal = () => {
    if (!currentEntry) return;
    setPendingVaultUrl(currentEntry.url);
    setActiveTab('personal');
    showToast('Unlock Personal Vault to save this site privately.');
  };

  const addVaultEntryWithKey = useCallback(
    async (rawInput: string, activeKey: CryptoKey): Promise<string | null> => {
      if (!user) return 'Please sign in first.';
      const trimmed = rawInput.trim();
      if (!trimmed) return 'Paste a website or app link.';
      const prepared = prepareSafeNavigation(trimmed, privacySettings);
      if (prepared.blocked || !prepared.url) {
        return prepared.security.reasons[0] || 'Enter a valid safe link.';
      }
      const title = deriveTitleFromUrl(prepared.url).slice(0, 80);
      const item: DecryptedVaultItem = {
        id: makeDocId('pv'),
        title,
        url: prepared.url.slice(0, 1024),
        addedAt: Date.now(),
      };
      const encDoc = await createVaultItemDoc(user.uid, activeKey, item);
      setEncryptedVaultDocs((prev) => [encDoc, ...prev]);
      setVaultItems((prev) => [item, ...prev]);
      showToast(`Encrypted & saved "${title}" in Personal only.`);
      return null;
    },
    [privacySettings, showToast, user]
  );

  const handleSetupVaultPassword = async (password: string): Promise<string | null> => {
    if (!user) return 'Please sign in first.';
    try {
      const { record, key } = await createVaultCredentials(password);
      await saveVaultVerifier(user.uid, record);
      setVaultConfigured(true);
      setVaultVerifier(record);
      setVaultKey(key);
      setVaultItems([]);
      showToast('Personal Vault password created.');

      if (pendingVaultUrl) {
        const queued = pendingVaultUrl;
        setPendingVaultUrl(null);
        await addVaultEntryWithKey(queued, key);
      }
      return null;
    } catch {
      return 'Could not save Personal password right now.';
    }
  };

  const handleUnlockVault = async (password: string): Promise<string | null> => {
    if (!user || !vaultVerifier) return 'Personal Vault is not set up yet.';
    try {
      const key = await verifyAndUnlockVault(password, vaultVerifier);
      if (!key) {
        return 'Incorrect password. Please try again.';
      }
      const decrypted = await decryptVaultDocs(key, encryptedVaultDocs);
      setVaultKey(key);
      setVaultItems(decrypted);
      showToast('Personal Vault unlocked.');

      if (pendingVaultUrl) {
        const queued = pendingVaultUrl;
        setPendingVaultUrl(null);
        await addVaultEntryWithKey(queued, key);
      }
      return null;
    } catch {
      return 'Could not unlock Personal Vault right now.';
    }
  };

  const handleChangeVaultPassword = async (
    currentPassword: string,
    newPassword: string
  ): Promise<string | null> => {
    if (!user || !vaultVerifier) return 'Personal Vault is not configured.';
    try {
      const verifiedKey = await verifyAndUnlockVault(currentPassword, vaultVerifier);
      if (!verifiedKey) {
        return 'Current password is incorrect.';
      }
      const { record: nextRecord, key: nextKey } = await createVaultCredentials(newPassword);
      const updatedDocs = await reencryptVaultWithNewPassword(
        user.uid,
        nextRecord,
        nextKey,
        vaultItems
      );
      setVaultVerifier(nextRecord);
      setVaultKey(nextKey);
      setEncryptedVaultDocs(updatedDocs);
      showToast('Personal password updated & sites re-encrypted.');
      return null;
    } catch {
      return 'Could not update password right now.';
    }
  };

  const handleResetVaultPassword = async (): Promise<string | null> => {
    if (!user) return 'Please sign in first.';
    try {
      await resetVaultCredentials(
        user.uid,
        encryptedVaultDocs.map((d) => d.id)
      );
      setVaultConfigured(false);
      setVaultVerifier(null);
      setVaultKey(null);
      setVaultItems([]);
      setEncryptedVaultDocs([]);
      showToast('Personal Vault reset. Create a new password now.');
      return null;
    } catch {
      return 'Could not reset Personal Vault right now. Check connection and try again.';
    }
  };

  const handleSetAccountPassword = async (newPassword: string): Promise<string | null> => {
    if (!user || !user.email) return 'No email linked to this account.';
    const hasPass = user.providerData.some((p) => p.providerId === 'password');
    try {
      if (hasPass) {
        await updatePassword(user, newPassword);
      } else {
        const cred = EmailAuthProvider.credential(user.email, newPassword);
        await linkWithCredential(user, cred);
      }
      await user.reload();
      setUser(auth.currentUser);
      showToast('Account login password saved! You can now sign in with Email + Password.');
      return null;
    } catch (err) {
      return mapAuthErrorMessage(err);
    }
  };

  const handleAddVaultByLink = async (rawInput: string): Promise<string | null> => {
    if (!vaultKey) return 'Unlock your Personal Vault first.';
    return addVaultEntryWithKey(rawInput, vaultKey);
  };

  const handleRemoveVaultItem = (id: string) => {
    if (!user) return;
    setVaultItems((prev) => prev.filter((i) => i.id !== id));
    setEncryptedVaultDocs((prev) => prev.filter((d) => d.id !== id));
    void deleteVaultItemDoc(user.uid, id);
    showToast('Removed from Personal Vault.');
  };

  const handleCopyCurrentUrl = async () => {
    if (!currentEntry) return;
    try {
      await navigator.clipboard.writeText(currentEntry.url);
      showToast('URL copied to clipboard.');
    } catch {
      showToast('Could not copy URL.');
    }
  };

  const handleToggleTheme = () => {
    const nextTheme: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    persistPrefs({ theme: nextTheme });
  };

  const handleSetTheme = (nextTheme: ThemeMode) => {
    setTheme(nextTheme);
    persistPrefs({ theme: nextTheme });
  };

  const handleSetDefaultViewMode = (mode: UserAgentMode) => {
    setDefaultViewMode(mode);
    updateActiveBrowserTab((bTab) => ({ ...bTab, userAgentMode: mode }));
    persistPrefs({ defaultViewMode: mode });
    showToast(`Default view set to ${mode === 'desktop' ? 'Desktop' : 'Mobile'}.`);
  };

  const handleToggleDirectOpenMode = () => {
    setDirectOpenMode((prev) => {
      const next = !prev;
      saveDirectOpenMode(next);
      showToast(
        next
          ? '1-Tap Direct Open ON — shortcuts open directly.'
          : '1-Tap Direct Open OFF — showing launcher card first.'
      );
      return next;
    });
  };

  const handleSaveProfileName = (name: string) => {
    setProfileName(name);
    persistPrefs({ profileName: name });
    if (user) {
      void syncUserDirectoryEntry(user.uid, name, user.email || '', photoUrl);
    }
    showToast(name ? `Profile saved as "${name}".` : 'Profile name cleared.');
  };

  const handleSaveProfileFromModal = async (nextName: string, nextPhotoUrl: string) => {
    if (!user) return;
    setProfileName(nextName);
    setPhotoUrl(nextPhotoUrl);
    await updateUserPreferences(user.uid, {
      profileName: nextName,
      photoUrl: nextPhotoUrl,
      theme,
      defaultViewMode,
      privacy: privacySettings,
    });
    try {
      await updateProfile(user, {
        displayName: nextName || null,
        photoURL: nextPhotoUrl.startsWith('https://') ? nextPhotoUrl : null,
      });
    } catch {
      // Display name/photo persisted in Firestore even if Auth profile sync skips
    }
    await syncUserDirectoryEntry(user.uid, nextName, user.email || '', nextPhotoUrl);
    showToast('Profile name & picture updated!');
  };

  const handleSendVerificationEmail = async (): Promise<string | null> => {
    if (!user) return 'Please sign in first.';
    try {
      await sendEmailVerification(user);
      return 'Verification email sent! Check your Inbox and Spam.';
    } catch (err) {
      return mapAuthErrorMessage(err);
    }
  };

  const handleInstantVerifyGoogle = async (): Promise<string | null> => {
    if (!user) return 'Please sign in first.';
    try {
      await linkWithPopup(user, googleProvider);
      await user.reload();
      const refreshed = auth.currentUser;
      setUser(refreshed);
      setEmailVerifiedState(Boolean(refreshed?.emailVerified));
      showToast('Account verified with Google!');
      return null;
    } catch (err) {
      return mapAuthErrorMessage(err);
    }
  };

  const handleSaveSiteNoticePayload = async (payload: {
    noticeType: NoticeCategory;
    eventTitle: string;
    noticeText: string;
    noticeEnabled: boolean;
  }) => {
    if (!user || !isAdminAccount(user.email, designatedAdminEmail)) return;
    const updated = await saveSiteNotice(user.uid, {
      ...payload,
      requireApproval: Boolean(siteNotice?.requireApproval),
    });
    setSiteNotice(updated);
    showToast(
      updated.noticeEnabled
        ? 'Notice / Event published live!'
        : 'Notice saved (currently hidden).'
    );
  };

  const handleToggleRequireApproval = async (next: boolean) => {
    if (!user || !isAdminAccount(user.email, designatedAdminEmail)) return;
    const updated = await saveUserApprovalPolicy(user.uid, next, siteNotice);
    setSiteNotice(updated);
    showToast(
      next
        ? 'User Approval ON — new signups wait for Admin approval.'
        : 'User Approval OFF — new signups enter automatically.'
    );
  };

  const handleUpdateAdminEmail = async (newEmail: string): Promise<string | null> => {
    if (!user || !isAdminAccount(user.email, designatedAdminEmail)) {
      return 'Admin access required.';
    }
    const cleanEmail = newEmail.trim().toLowerCase();
    try {
      await verifyBeforeUpdateEmail(user, cleanEmail);
      const saved = await saveAdminEmailSetting(user.uid, cleanEmail);
      setDesignatedAdminEmail(saved);
      showToast(`Confirmation link sent to ${cleanEmail} & Admin role updated.`);
      return null;
    } catch (err) {
      return mapAuthErrorMessage(err);
    }
  };

  const handleUpdatePrivacySetting = <K extends keyof PrivacySettings>(
    key: K,
    value: PrivacySettings[K]
  ) => {
    const next = { ...privacySettings, [key]: value };
    setPrivacySettings(next);
    persistPrefs({ privacy: next });
    if (key === 'privateSession') {
      showToast(value ? 'Private Session ON — history paused.' : 'Private Session OFF.');
    }
  };

  const handleClearAllData = () => {
    if (!user) return;
    const bmIds = bookmarks.map((b) => b.id);
    const histIds = history.map((h) => h.id);
    const scIds = shortcuts.map((s) => s.id);
    const pvIds = encryptedVaultDocs.map((v) => v.id);

    setHistory([]);
    setBookmarks([]);
    setProfileName('');
    setDefaultViewMode('mobile');
    setPrivacySettings(DEFAULT_PRIVACY_SETTINGS);
    setShortcuts(DEFAULT_SHORTCUTS);
    setVaultItems([]);
    setEncryptedVaultDocs([]);
    const freshTab = createEmptyTab(makeTabId(), 'mobile');
    setBrowserTabs([freshTab]);
    setActiveBrowserTabId(freshTab.id);
    setTabsModalOpen(false);

    void clearAllUserDataDocs(user.uid, bmIds, histIds, scIds, pvIds);
    showToast('All account browser data cleared.');
  };

  const handleSignOut = async () => {
    lockVault();
    await signOut(auth);
  };

  if (!authReady || dataLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#55b9f3] text-[#06223b] dark:bg-[#0e2336] dark:text-[#eaf6ff]">
        <div className="neu-board rounded-[28px] px-10 py-8 text-center">
          <div className="font-display text-2xl font-bold">
            Alosh <span className="text-[#0c3b61] dark:text-[#55b9f3]">Web</span>
          </div>
          <p className="mt-2 text-xs font-semibold text-[#0c3b61] dark:text-[#9bc4e2]">
            Preparing your private workspace...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen theme={theme} onToggleTheme={handleToggleTheme} />;
  }

  const isCurrentUserAdmin = isAdminAccount(user.email, designatedAdminEmail);

  if (accountAccessStatus !== 'active' && !isCurrentUserAdmin) {
    const isPending = accountAccessStatus === 'pending';
    const isDeleted = accountAccessStatus === 'deleted';
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#55b9f3] px-4 text-[#06223b] dark:bg-[#0e2336] dark:text-[#eaf6ff]">
        <div className="neu-board w-full max-w-md rounded-[28px] p-7 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#991b1b]/15 text-[#991b1b] dark:bg-red-950/50 dark:text-red-300">
            {isPending ? (
              <Clock className="h-7 w-7 text-[#082947] dark:text-[#55b9f3]" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-7 w-7" aria-hidden="true" />
            )}
          </div>
          <h1 className="font-display mt-4 text-2xl font-bold">
            {isPending
              ? 'Waiting for Admin Approval'
              : isDeleted
              ? 'Account Deleted'
              : 'Account Restricted'}
          </h1>
          <p className="mt-2 text-xs leading-relaxed font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
            {isPending
              ? `Your account (${user.email || user.uid}) is waiting for approval from the Administrator (${DEFAULT_ADMIN_EMAIL}).`
              : isDeleted
              ? `Your account (${user.email || user.uid}) has been deleted by the Administrator.`
              : `Access for ${user.email || user.uid} is currently paused by the Administrator.`}
          </p>
          <div className="mt-6 space-y-2.5">
            {isPending && (
              <button
                type="button"
                onClick={() => void loadUserWorkspace(user)}
                className="btn-3d btn-3d-primary inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-5 text-xs font-bold"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Check Approval Status</span>
              </button>
            )}
            {isDeleted && (
              <button
                type="button"
                onClick={async () => {
                  try {
                    await deleteUser(user);
                    showToast('Your sign-in account has been permanently removed.');
                  } catch (err) {
                    showToast(mapAuthErrorMessage(err));
                  }
                }}
                className="btn-3d btn-3d-danger-soft inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-5 text-xs font-bold"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Permanently Delete My Login</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              className="btn-3d btn-3d-surface inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-5 text-xs font-bold"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#55b9f3] text-[#06223b] transition-colors dark:bg-[#0e2336] dark:text-[#eaf6ff]">
      {isBrowsing ? (
        loadProgress > 0 && (
          <div
            aria-label="Page loading progress"
            role="progressbar"
            aria-valuenow={loadProgress}
            aria-valuemin={0}
            aria-valuemax={100}
            className="fixed top-0 right-0 left-0 z-50 h-[3px] bg-black/10"
          >
            <div
              className="h-full bg-[#22c55e] shadow-[0_0_8px_rgba(34,197,94,0.8)] transition-all duration-200"
              style={{ width: `${loadProgress}%` }}
            />
          </div>
        )
      ) : (
        <TopBar
          onGoHome={handleGoHome}
          profileName={profileName}
          photoUrl={photoUrl}
          accountEmail={user.email || user.uid}
          onOpenProfile={() => setProfileModalOpen(true)}
        />
      )}

      <main
        className={
          isBrowsing
            ? 'm-0 w-full flex-1 p-0 pb-[56px]'
            : 'mx-auto w-full max-w-6xl flex-1 px-2.5 pt-2 pb-[56px] sm:px-6 sm:pt-4 md:pb-12'
        }
      >
        <div
          className={
            isBrowsing
              ? 'w-full p-0'
              : 'neu-board rounded-[24px] p-3.5 sm:rounded-[32px] sm:p-8'
          }
        >
          {workspaceOffline && !isBrowsing && (
            <div
              role="alert"
              className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#06223b]/20 bg-[#ffea00]/85 px-4 py-2.5 text-xs font-bold text-[#06223b]"
            >
              <span>Could not reach cloud sync right now. Check your internet connection.</span>
              <button
                type="button"
                onClick={() => user && void loadUserWorkspace(user)}
                className="btn-3d btn-3d-primary min-h-[34px] cursor-pointer rounded-xl px-3.5 text-xs font-bold"
              >
                Retry Sync
              </button>
            </div>
          )}

          {activeTab === 'home' && !showAndroidKit && !isBrowsing && (
            <div className="mb-4 space-y-2 sm:mb-7 sm:space-y-2.5">
              <div className="flex flex-col gap-2.5 border-b border-[#06223b]/15 pb-3.5 sm:gap-3 sm:pb-5 md:flex-row md:items-center md:gap-3.5 dark:border-[#eaf6ff]/12">
                <form
                  onSubmit={handleFormSubmit}
                  aria-label="Browser navigation bar"
                  className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5"
                >
                  <button
                    type="button"
                    onClick={handleBack}
                    disabled={!canGoBack}
                    aria-label="Go back"
                    className="btn-3d btn-3d-surface flex h-11 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl sm:w-11"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={handleForward}
                    disabled={!canGoForward}
                    aria-label="Go forward"
                    className="btn-3d btn-3d-surface hidden h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl sm:flex"
                  >
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={isDashboard ? () => setTabsModalOpen(true) : handleGoHome}
                    aria-label={
                      isDashboard ? `Open tabs (${browserTabs.length} open)` : 'Home'
                    }
                    className="btn-3d btn-3d-surface flex h-11 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl sm:w-11"
                  >
                    {isDashboard ? (
                      <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-md border-[1.75px] border-current px-1 text-[11px] font-extrabold leading-none">
                        {browserTabs.length}
                      </span>
                    ) : (
                      <Home className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>

                  <div className="relative min-w-0 flex-1">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#0c3b61] dark:text-[#9bc4e2]"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={urlInput}
                      onChange={(e) => {
                        const nextValue = e.target.value;
                        updateActiveBrowserTab((bTab) => ({
                          ...bTab,
                          urlInput: nextValue,
                        }));
                      }}
                      placeholder="Search or enter safe URL..."
                      aria-label="Search or enter URL"
                      enterKeyHint="go"
                      className="input-recessed h-11 w-full rounded-xl pr-3 pl-10 text-sm font-semibold focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn-3d btn-3d-primary h-11 shrink-0 cursor-pointer whitespace-nowrap rounded-xl px-5 text-sm font-bold"
                  >
                    Go
                  </button>
                  <button
                    type="button"
                    onClick={handleReload}
                    aria-label="Reload page"
                    className="btn-3d btn-3d-surface hidden h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl sm:flex"
                  >
                    <RotateCw className="h-4 w-4" aria-hidden="true" />
                  </button>
                </form>
              </div>

              <div className="relative h-[3px] w-full overflow-hidden rounded-full bg-transparent">
                {loadProgress > 0 && (
                  <div
                    aria-label="Page loading progress"
                    role="progressbar"
                    aria-valuenow={loadProgress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-full w-full bg-[#06223b]/15 dark:bg-[#eaf6ff]/15"
                  >
                    <div
                      className="h-full bg-[#22c55e] transition-all duration-200"
                      style={{ width: `${loadProgress}%` }}
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {showAndroidKit ? (
            <AndroidKitView
              onToast={showToast}
              onBack={() => {
                setShowAndroidKit(false);
                scrollToTop();
              }}
            />
          ) : (
            <>
              {activeTab === 'home' && isHomePage && (
                <HomeView
                  profileName={profileName}
                  isAdmin={isCurrentUserAdmin}
                  siteNotice={siteNotice}
                  privateSession={privacySettings.privateSession}
                  directOpenMode={directOpenMode}
                  shortcuts={shortcuts}
                  onOpenUrl={(url, title) => navigateToUrl(url, title)}
                  onAddShortcutClick={() => setAddShortcutOpen(true)}
                  onDeleteShortcut={handleDeleteShortcut}
                  onResetShortcuts={handleResetShortcuts}
                  onOpenAndroidKit={handleOpenAndroidKit}
                  onOpenQrModal={() => setQrModalOpen(true)}
                  onOpenPersonal={() => handleSelectTab('personal')}
                  onOpenAdminPanel={(tab) => {
                    setAdminPanelTab(tab);
                    setAdminPanelOpen(true);
                  }}
                />
              )}

              {activeTab === 'home' && activeSearchQuery && !currentEntry && (
                <SearchResultsView
                  query={activeSearchQuery}
                  onOpenArticle={(articleUrl, title) => navigateToUrl(articleUrl, title)}
                  onBackHome={handleGoHome}
                />
              )}

              {activeTab === 'home' && currentEntry && (
                <BrowserViewport
                  key={activeBrowserTabId}
                  url={currentEntry.url}
                  title={currentEntry.title}
                  userAgentMode={userAgentMode}
                  forceEmbed={forceEmbed}
                  reloadToken={reloadToken}
                  isBookmarked={isCurrentBookmarked}
                  isPrivateLaunch={currentEntry.isPrivateLaunch}
                  directOpenMode={directOpenMode}
                  security={currentEntry.security}
                  removedTrackersCount={currentEntry.removedTrackersCount}
                  upgradedHttps={currentEntry.upgradedHttps}
                  warningDismissed={Boolean(currentEntry.warningDismissed)}
                  onDismissWarning={handleDismissWarning}
                  onBackToSafety={handleGoHome}
                  onToggleBookmark={handleToggleBookmark}
                  onSaveToPersonal={handleSaveCurrentToPersonal}
                  onToggleForceEmbed={() =>
                    updateActiveBrowserTab((bTab) => ({
                      ...bTab,
                      forceEmbed: !bTab.forceEmbed,
                    }))
                  }
                  onToggleDirectOpenMode={handleToggleDirectOpenMode}
                  onOpenAndroidKit={handleOpenAndroidKit}
                  onCopyUrl={handleCopyCurrentUrl}
                  onSwitchUserAgent={(mode) =>
                    updateActiveBrowserTab((bTab) => ({
                      ...bTab,
                      userAgentMode: mode,
                    }))
                  }
                  onLoadDone={() => setLoadProgress(0)}
                />
              )}

              {activeTab === 'bookmarks' && (
                <BookmarksView
                  bookmarks={bookmarks}
                  directOpenMode={directOpenMode}
                  onAddBookmarkByLink={handleAddBookmarkByLink}
                  onOpenUrl={(url, title) => navigateToUrl(url, title)}
                  onRemoveBookmark={(id) => {
                    setBookmarks((prev) => prev.filter((b) => b.id !== id));
                    if (user) void deleteBookmarkDoc(user.uid, id);
                    showToast('Bookmark removed.');
                  }}
                  onToast={showToast}
                />
              )}

              {activeTab === 'personal' && (
                <PersonalView
                  accountEmail={user.email || user.uid}
                  isAdmin={isCurrentUserAdmin}
                  siteNotice={siteNotice}
                  onSaveSiteNotice={handleSaveSiteNoticePayload}
                  onOpenAdminPanel={(tab) => {
                    setAdminPanelTab(tab);
                    setAdminPanelOpen(true);
                  }}
                  photoUrl={photoUrl}
                  profileName={profileName}
                  onSaveProfileName={handleSaveProfileName}
                  theme={theme}
                  onSetTheme={handleSetTheme}
                  themePreset={themePreset}
                  onSetThemePreset={setThemePreset}
                  defaultViewMode={defaultViewMode}
                  onSetDefaultViewMode={handleSetDefaultViewMode}
                  directOpenMode={directOpenMode}
                  onToggleDirectOpenMode={handleToggleDirectOpenMode}
                  privacySettings={privacySettings}
                  onUpdatePrivacySetting={handleUpdatePrivacySetting}
                  bookmarksCount={bookmarks.length}
                  shortcutsCount={shortcuts.length}
                  history={history}
                  vaultConfigured={vaultConfigured}
                  vaultUnlocked={Boolean(vaultKey)}
                  vaultItems={vaultItems}
                  encryptedVaultCount={encryptedVaultDocs.length}
                  pendingVaultUrl={pendingVaultUrl}
                  onSetupVaultPassword={handleSetupVaultPassword}
                  onUnlockVault={handleUnlockVault}
                  onChangeVaultPassword={handleChangeVaultPassword}
                  onResetVaultPassword={handleResetVaultPassword}
                  hasPasswordProvider={user.providerData.some((p) => p.providerId === 'password')}
                  onSetAccountPassword={user.email ? handleSetAccountPassword : undefined}
                  onLockVault={() => {
                    lockVault();
                    showToast('Personal Vault locked.');
                  }}
                  onAddVaultByLink={handleAddVaultByLink}
                  onRemoveVaultItem={handleRemoveVaultItem}
                  onOpenVaultUrl={(url, title) =>
                    navigateToUrl(url, title, { privateLaunch: true })
                  }
                  onOpenUrl={(url, title) => navigateToUrl(url, title)}
                  onRemoveHistoryItem={(id) => {
                    setHistory((prev) => prev.filter((h) => h.id !== id));
                    if (user) void deleteHistoryDoc(user.uid, id);
                  }}
                  onClearHistory={() => {
                    const ids = history.map((h) => h.id);
                    setHistory([]);
                    if (user) void clearHistoryDocs(user.uid, ids);
                    showToast('Browsing history cleared.');
                  }}
                  onResetShortcuts={handleResetShortcuts}
                  onClearAllData={handleClearAllData}
                  onSignOut={handleSignOut}
                  onOpenAndroidKit={handleOpenAndroidKit}
                />
              )}
            </>
          )}
        </div>
      </main>

      {!isBrowsing && (
        <footer className="hidden border-t border-[#06223b]/12 pt-3 pb-10 text-center text-xs font-bold text-[#06223b] md:block dark:border-[#eaf6ff]/10 dark:text-[#9bc4e2]">
          Powered by Alosh132.CEO · 100% Free Forever
        </footer>
      )}

      <nav
        aria-label="Bottom navigation"
        className="fixed right-0 bottom-0 left-0 z-30 block border-t border-[#06223b]/15 bg-[#55b9f3]/95 backdrop-blur-md dark:border-[#eaf6ff]/12 dark:bg-[#0e2336]/95"
      >
        <div className="grid h-14 grid-cols-3 items-center justify-items-center px-1 pb-safe">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const isSmartHome = tab.id === 'home';
            const homeShowsBack =
              isSmartHome && (isBrowsing || (activeTab === 'home' && !isDashboard));
            const homeShowsTabs = isSmartHome && isDashboard;

            const label = homeShowsBack ? 'Back' : homeShowsTabs ? 'Tabs' : tab.label;
            const handleClick = () => {
              if (homeShowsBack) {
                handleBack();
              } else if (homeShowsTabs) {
                setTabsModalOpen(true);
              } else {
                handleSelectTab(tab.id);
              }
            };

            return (
              <button
                key={tab.id}
                type="button"
                onClick={handleClick}
                aria-current={isActive ? 'page' : undefined}
                aria-label={
                  homeShowsTabs ? `Open tabs (${browserTabs.length} open)` : undefined
                }
                className={`btn-press flex h-12 cursor-pointer flex-row items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold ${
                  isActive
                    ? 'bg-[#082947] text-[#f2faff] dark:bg-[#55b9f3] dark:text-[#051c31]'
                    : 'text-[#0c3b61] dark:text-[#9bc4e2]'
                }`}
              >
                {homeShowsBack ? (
                  <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                ) : homeShowsTabs ? (
                  <span
                    className="inline-flex h-3.5 min-w-[14px] items-center justify-center rounded-[4px] border-[1.5px] border-current px-0.5 text-[9px] font-extrabold leading-none"
                    aria-hidden="true"
                  >
                    {browserTabs.length}
                  </span>
                ) : (
                  <Icon className="h-3 w-3" aria-hidden="true" />
                )}
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <AddShortcutModal
        open={addShortcutOpen}
        onClose={() => setAddShortcutOpen(false)}
        onSave={handleAddShortcut}
      />

      <QrConnectModal
        open={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        onOpenAndroidKit={handleOpenAndroidKit}
        onToast={showToast}
        appUrl={LIVE_ALOSH_WEB_URL}
      />

      <TabsModal
        open={tabsModalOpen}
        tabs={browserTabs}
        activeTabId={activeBrowserTabId}
        onClose={() => setTabsModalOpen(false)}
        onSelectTab={handleSwitchBrowserTab}
        onNewTab={handleCreateNewTab}
        onCloseTab={handleCloseBrowserTab}
        onCloseAllTabs={handleCloseAllBrowserTabs}
      />

      <SocialChannelCheckerModal
        open={socialInspectorOpen}
        platform={socialInspectorPlatform}
        initialQuery={socialInspectorInitialQuery}
        onClose={() => setSocialInspectorOpen(false)}
      />

      <ProfileSettingsModal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        accountEmail={user.email || user.uid}
        emailVerified={emailVerifiedState}
        isAdmin={isCurrentUserAdmin}
        profileName={profileName}
        photoUrl={photoUrl}
        theme={theme}
        onSetTheme={handleSetTheme}
        themePreset={themePreset}
        onSetThemePreset={setThemePreset}
        hasPasswordProvider={user.providerData.some((p) => p.providerId === 'password')}
        onSaveProfile={handleSaveProfileFromModal}
        onChangePassword={handleSetAccountPassword}
        onSendVerificationEmail={handleSendVerificationEmail}
        onInstantVerifyGoogle={handleInstantVerifyGoogle}
        onOpenAdminPanel={(tab) => {
          setAdminPanelTab(tab || 'users');
          setAdminPanelOpen(true);
        }}
        onSignOut={handleSignOut}
      />

      {isCurrentUserAdmin && (
        <AdminPanelModal
          open={adminPanelOpen}
          initialTab={adminPanelTab}
          onClose={() => setAdminPanelOpen(false)}
          currentAdminEmail={user.email || designatedAdminEmail || DEFAULT_ADMIN_EMAIL}
          siteNotice={siteNotice}
          requireApproval={Boolean(siteNotice?.requireApproval)}
          onToggleRequireApproval={handleToggleRequireApproval}
          onSaveSiteNotice={handleSaveSiteNoticePayload}
          onLoadUsers={loadAllUsersDirectory}
          onToggleUserStatus={async (targetUid, nextStatus) => {
            await setUserDirectoryStatus(targetUid, nextStatus);
            showToast(
              nextStatus === 'restricted'
                ? 'User access restricted.'
                : nextStatus === 'active'
                ? 'User approved & active!'
                : 'User status updated.'
            );
          }}
          onDeleteUserAccount={async (targetUid) => {
            await deleteUserAccountByAdmin(targetUid);
            showToast('User account deleted & access blocked.');
          }}
          onPurgeUserEntry={async (targetUid) => {
            await deleteUserDirectoryEntry(targetUid);
            showToast('User directory row erased.');
          }}
          onUpdateAdminPassword={handleSetAccountPassword}
          onUpdateAdminEmail={handleUpdateAdminEmail}
        />
      )}

      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-20 left-1/2 z-40 -translate-x-1/2 whitespace-nowrap rounded-xl bg-[#082947] px-4 py-2.5 text-xs font-bold text-[#f2faff] shadow-xl md:bottom-16 dark:bg-[#55b9f3] dark:text-[#051c31]"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
