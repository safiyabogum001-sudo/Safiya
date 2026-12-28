import { useState } from 'react';
import {
  Check,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Link2,
  Lock,
  LogOut,
  Monitor,
  Moon,
  Palette,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  THEME_PRESET_OPTIONS,
  type HistoryItem,
  type ThemeMode,
  type ThemePreset,
} from '../utils/storage';
import {
  extractHostname,
  formatTimestamp,
  isAndroidWebView,
  isLikelyFrameBlocked,
  type UserAgentMode,
} from '../utils/browser';
import type { PrivacySettings } from '../utils/security';
import { validateVaultPasswordPair } from '../utils/crypto';
import type {
  DecryptedVaultItem,
  NoticeCategory,
  SiteNoticeRecord,
} from '../services/userData';
import { isSafeAvatarUrl } from './ProfileSettingsModal';
import { SiteLogo } from './SiteLogo';

interface PersonalViewProps {
  accountEmail: string;
  isAdmin?: boolean;
  siteNotice?: SiteNoticeRecord | null;
  onSaveSiteNotice?: (payload: {
    noticeType: NoticeCategory;
    eventTitle: string;
    noticeText: string;
    noticeEnabled: boolean;
  }) => Promise<void>;
  onOpenAdminPanel?: (tab: 'notice' | 'users' | 'credentials') => void;
  photoUrl?: string;
  profileName: string;
  onSaveProfileName: (name: string) => void;
  theme: ThemeMode;
  onSetTheme: (theme: ThemeMode) => void;
  themePreset?: ThemePreset;
  onSetThemePreset?: (preset: ThemePreset) => void;
  defaultViewMode: UserAgentMode;
  onSetDefaultViewMode: (mode: UserAgentMode) => void;
  directOpenMode: boolean;
  onToggleDirectOpenMode: () => void;
  privacySettings: PrivacySettings;
  onUpdatePrivacySetting: <K extends keyof PrivacySettings>(
    key: K,
    value: PrivacySettings[K]
  ) => void;
  bookmarksCount: number;
  shortcutsCount: number;
  history: HistoryItem[];
  vaultConfigured: boolean;
  vaultUnlocked: boolean;
  vaultItems: DecryptedVaultItem[];
  encryptedVaultCount: number;
  pendingVaultUrl: string | null;
  onSetupVaultPassword: (password: string) => Promise<string | null>;
  onUnlockVault: (password: string) => Promise<string | null>;
  onChangeVaultPassword: (currentPassword: string, newPassword: string) => Promise<string | null>;
  onResetVaultPassword?: () => Promise<string | null>;
  hasPasswordProvider?: boolean;
  onSetAccountPassword?: (newPassword: string) => Promise<string | null>;
  onLockVault: () => void;
  onAddVaultByLink: (rawUrl: string) => Promise<string | null>;
  onRemoveVaultItem: (id: string) => void;
  onOpenVaultUrl: (url: string, title?: string) => void;
  onOpenUrl: (url: string, title?: string) => void;
  onRemoveHistoryItem: (id: string) => void;
  onClearHistory: () => void;
  onResetShortcuts: () => void;
  onClearAllData: () => void;
  onSignOut: () => void;
  onOpenAndroidKit?: () => void;
}

interface ToggleRowProps {
  id: string;
  title: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}

function NeuToggleRow({ id, title, description, checked, onToggle }: ToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <div className="min-w-0">
        <label
          htmlFor={id}
          className="block cursor-pointer text-sm font-bold text-[#06223b] dark:text-[#eaf6ff]"
        >
          {title}
        </label>
        <p className="mt-0.5 text-xs font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
          {description}
        </p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        data-checked={checked}
        onClick={onToggle}
        className="neu-switch-track relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full p-1 transition-colors"
      >
        <span
          aria-hidden="true"
          className={`h-6 w-6 rounded-full bg-[#eef8ff] shadow-md transition-transform duration-150 dark:bg-[#0e2336] ${
            checked ? 'translate-x-6' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

export function PersonalView({
  accountEmail,
  isAdmin = false,
  siteNotice = null,
  onSaveSiteNotice,
  onOpenAdminPanel,
  photoUrl = '',
  profileName,
  onSaveProfileName,
  theme,
  onSetTheme,
  themePreset,
  onSetThemePreset,
  defaultViewMode,
  onSetDefaultViewMode,
  directOpenMode,
  onToggleDirectOpenMode,
  privacySettings,
  onUpdatePrivacySetting,
  bookmarksCount,
  shortcutsCount,
  history,
  vaultConfigured,
  vaultUnlocked,
  vaultItems,
  encryptedVaultCount,
  pendingVaultUrl,
  onSetupVaultPassword,
  onUnlockVault,
  onChangeVaultPassword,
  onResetVaultPassword,
  hasPasswordProvider = false,
  onSetAccountPassword,
  onLockVault,
  onAddVaultByLink,
  onRemoveVaultItem,
  onOpenVaultUrl,
  onOpenUrl,
  onRemoveHistoryItem,
  onClearHistory,
  onResetShortcuts,
  onClearAllData,
  onSignOut,
  onOpenAndroidKit,
}: PersonalViewProps) {
  const inAndroidApp = isAndroidWebView();
  // Setup / Unlock password states
  const [newVaultPass, setNewVaultPass] = useState('');
  const [confirmVaultPass, setConfirmVaultPass] = useState('');
  const [unlockPass, setUnlockPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [vaultAuthError, setVaultAuthError] = useState<string | null>(null);
  const [vaultBusy, setVaultBusy] = useState(false);
  const [confirmVaultReset, setConfirmVaultReset] = useState(false);

  // Change password states
  const [changePassOpen, setChangePassOpen] = useState(false);
  const [oldPass, setOldPass] = useState('');
  const [nextPass, setNextPass] = useState('');
  const [nextPassConfirm, setNextPassConfirm] = useState('');
  const [changePassError, setChangePassError] = useState<string | null>(null);

  // Account Login Password states (link/update Firebase Auth email+password)
  const [acctPass, setAcctPass] = useState('');
  const [acctPassConfirm, setAcctPassConfirm] = useState('');
  const [acctPassBusy, setAcctPassBusy] = useState(false);
  const [acctPassError, setAcctPassError] = useState<string | null>(null);
  const [acctPassSaved, setAcctPassSaved] = useState<string | null>(null);

  // Add private site by link states
  const [vaultLinkInput, setVaultLinkInput] = useState('');
  const [vaultLinkError, setVaultLinkError] = useState<string | null>(null);
  const [addingLink, setAddingLink] = useState(false);

  // Preferences & Admin states
  const [nameDraft, setNameDraft] = useState(profileName);
  const [savedNotice, setSavedNotice] = useState(false);
  const [historyQuery, setHistoryQuery] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [noticeDraft, setNoticeDraft] = useState(siteNotice?.noticeText || '');
  const [noticeEnabled, setNoticeEnabled] = useState(Boolean(siteNotice?.noticeEnabled));
  const [savingNotice, setSavingNotice] = useState(false);

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErr = validateVaultPasswordPair(newVaultPass, confirmVaultPass);
    if (validationErr) {
      setVaultAuthError(validationErr);
      return;
    }
    setVaultAuthError(null);
    setVaultBusy(true);
    try {
      const err = await onSetupVaultPassword(newVaultPass);
      if (err) {
        setVaultAuthError(err);
      } else {
        setNewVaultPass('');
        setConfirmVaultPass('');
      }
    } finally {
      setVaultBusy(false);
    }
  };

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unlockPass) {
      setVaultAuthError('Enter your Personal Vault password.');
      return;
    }
    setVaultAuthError(null);
    setVaultBusy(true);
    try {
      const err = await onUnlockVault(unlockPass);
      if (err) {
        setVaultAuthError(err);
      } else {
        setUnlockPass('');
      }
    } finally {
      setVaultBusy(false);
    }
  };

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oldPass) {
      setChangePassError('Enter your current Personal Vault password.');
      return;
    }
    const validationErr = validateVaultPasswordPair(nextPass, nextPassConfirm);
    if (validationErr) {
      setChangePassError(validationErr);
      return;
    }
    setChangePassError(null);
    setVaultBusy(true);
    try {
      const err = await onChangeVaultPassword(oldPass, nextPass);
      if (err) {
        setChangePassError(err);
      } else {
        setOldPass('');
        setNextPass('');
        setNextPassConfirm('');
        setChangePassOpen(false);
      }
    } finally {
      setVaultBusy(false);
    }
  };

  const handleAddPrivateLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingLink(true);
    try {
      const err = await onAddVaultByLink(vaultLinkInput);
      if (err) {
        setVaultLinkError(err);
      } else {
        setVaultLinkError(null);
        setVaultLinkInput('');
      }
    } finally {
      setAddingLink(false);
    }
  };

  // Locked or First-time Setup gate
  if (!vaultConfigured || !vaultUnlocked) {
    return (
      <div className="mx-auto max-w-md py-6">
        <div className="neu-inset-panel rounded-[28px] p-7 sm:p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl glyph-3d">
            {vaultConfigured ? (
              <Lock className="h-7 w-7" aria-hidden="true" />
            ) : (
              <KeyRound className="h-7 w-7" aria-hidden="true" />
            )}
          </div>

          <h1 className="font-display mt-5 text-center text-2xl font-bold text-[#06223b] dark:text-[#eaf6ff]">
            {vaultConfigured ? 'Unlock Personal Vault' : 'Set Personal Password'}
          </h1>
          <p className="mt-2 text-center text-xs leading-relaxed font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
            {vaultConfigured
              ? `Enter your password to view your encrypted Personal sites (${encryptedVaultCount} locked) and Recent History.`
              : 'Create a private password for your Personal page. Your saved sites and Recent History stay protected behind your Personal password.'}
          </p>

          {pendingVaultUrl && (
            <div className="mt-4 rounded-xl bg-[#082947]/10 px-3.5 py-2.5 text-center text-xs font-bold text-[#06223b] dark:bg-[#55b9f3]/15 dark:text-[#eaf6ff]">
              {vaultConfigured
                ? 'Unlock to finish saving your selected link privately.'
                : 'Set your password to save your selected link privately.'}
            </div>
          )}

          {!vaultConfigured ? (
            <form onSubmit={handleSetupSubmit} noValidate className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="vault-new-password"
                  className="block text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="vault-new-password"
                    type={showPass ? 'text' : 'password'}
                    value={newVaultPass}
                    onChange={(e) => {
                      setNewVaultPass(e.target.value);
                      if (vaultAuthError) setVaultAuthError(null);
                    }}
                    placeholder="At least 6 characters"
                    autoComplete="new-password"
                    className="input-recessed h-11 w-full rounded-xl pr-11 pl-3.5 text-sm font-semibold focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                    className="btn-press absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[#0c3b61] dark:text-[#9bc4e2]"
                  >
                    {showPass ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="vault-confirm-password"
                  className="block text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]"
                >
                  Confirm Password
                </label>
                <input
                  id="vault-confirm-password"
                  type={showPass ? 'text' : 'password'}
                  value={confirmVaultPass}
                  onChange={(e) => {
                    setConfirmVaultPass(e.target.value);
                    if (vaultAuthError) setVaultAuthError(null);
                  }}
                  placeholder="Re-enter your password"
                  autoComplete="new-password"
                  className="input-recessed mt-1.5 h-11 w-full rounded-xl px-3.5 text-sm font-semibold focus:outline-none"
                />
              </div>

              {vaultAuthError && (
                <p
                  role="alert"
                  className="rounded-xl bg-[#991b1b]/12 px-3 py-2 text-xs font-bold text-[#991b1b] dark:bg-red-950/50 dark:text-red-200"
                >
                  {vaultAuthError}
                </p>
              )}

              <button
                type="submit"
                disabled={vaultBusy}
                className="btn-3d btn-3d-primary min-h-[46px] w-full cursor-pointer rounded-xl px-5 text-sm font-bold"
              >
                {vaultBusy ? 'Creating Lock...' : 'Set Password & Open Personal'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleUnlockSubmit} noValidate className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="vault-unlock-password"
                  className="block text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]"
                >
                  Personal Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="vault-unlock-password"
                    type={showPass ? 'text' : 'password'}
                    value={unlockPass}
                    onChange={(e) => {
                      setUnlockPass(e.target.value);
                      if (vaultAuthError) setVaultAuthError(null);
                    }}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    className="input-recessed h-11 w-full rounded-xl pr-11 pl-3.5 text-sm font-semibold focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                    className="btn-press absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[#0c3b61] dark:text-[#9bc4e2]"
                  >
                    {showPass ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {vaultAuthError && (
                <p
                  role="alert"
                  className="rounded-xl bg-[#991b1b]/12 px-3 py-2 text-xs font-bold text-[#991b1b] dark:bg-red-950/50 dark:text-red-200"
                >
                  {vaultAuthError}
                </p>
              )}

              <button
                type="submit"
                disabled={vaultBusy}
                className="btn-3d btn-3d-primary inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold"
              >
                <Unlock className="h-4 w-4" aria-hidden="true" />
                <span>{vaultBusy ? 'Unlocking...' : 'Unlock Personal Vault'}</span>
              </button>

              {onResetVaultPassword && (
                <div className="pt-1 text-center">
                  {!confirmVaultReset ? (
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmVaultReset(true);
                        setVaultAuthError(null);
                      }}
                      className="btn-press cursor-pointer text-xs font-bold text-[#0c3b61] hover:underline dark:text-[#55b9f3]"
                    >
                      Forgot Personal Password? Reset Vault
                    </button>
                  ) : (
                    <div className="mt-2 space-y-2.5 rounded-xl bg-[#991b1b]/10 p-3 text-left dark:bg-red-950/40">
                      <p className="text-[11px] leading-relaxed font-bold text-[#991b1b] dark:text-red-200">
                        Resetting lets you create a new Personal Password right away. Locked encrypted Personal links ({encryptedVaultCount}) will be cleared, while your Shortcuts, Bookmarks &amp; History stay safe.
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={vaultBusy}
                          onClick={async () => {
                            setVaultBusy(true);
                            setVaultAuthError(null);
                            try {
                              const err = await onResetVaultPassword();
                              if (err) {
                                setVaultAuthError(err);
                              } else {
                                setConfirmVaultReset(false);
                                setUnlockPass('');
                              }
                            } finally {
                              setVaultBusy(false);
                            }
                          }}
                          className="btn-3d btn-3d-danger-soft min-h-[36px] flex-1 cursor-pointer rounded-lg px-3 text-xs font-bold"
                        >
                          {vaultBusy ? 'Resetting...' : 'Yes, Reset Password'}
                        </button>
                        <button
                          type="button"
                          disabled={vaultBusy}
                          onClick={() => setConfirmVaultReset(false)}
                          className="btn-3d btn-3d-surface min-h-[36px] cursor-pointer rounded-lg px-3 text-xs font-bold"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </form>
          )}

          {isAdmin && onOpenAdminPanel && (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-[#06223b]/15 pt-4 dark:border-[#eaf6ff]/12">
              <button
                type="button"
                onClick={() => onOpenAdminPanel('users')}
                className="btn-3d btn-3d-primary inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Open Admin Controls</span>
              </button>
            </div>
          )}

          <div className="mt-6 flex items-center justify-between border-t border-[#06223b]/15 pt-4 dark:border-[#eaf6ff]/12">
            <span className="truncate text-[11px] font-semibold text-[#0c3b61] dark:text-[#9bc4e2]">
              {accountEmail}
            </span>
            <button
              type="button"
              onClick={onSignOut}
              className="btn-press inline-flex shrink-0 cursor-pointer items-center gap-1 text-xs font-bold text-[#06223b] hover:underline dark:text-[#eaf6ff]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Unlocked Personal Vault View
  const trimmedDraft = nameDraft.trim();
  const displayLabel = profileName || 'Personal User';
  const initials = (profileName || accountEmail || 'A')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

  const filteredHistory = history.filter(
    (h) =>
      h.title.toLowerCase().includes(historyQuery.toLowerCase()) ||
      h.url.toLowerCase().includes(historyQuery.toLowerCase())
  );

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfileName(trimmedDraft);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div
            aria-hidden="true"
            className="font-display glyph-3d flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[20px] text-2xl font-bold"
          >
            {isSafeAvatarUrl(photoUrl) ? (
              <img
                src={
                  photoUrl.startsWith('/avatars/')
                    ? `${import.meta.env.BASE_URL}${photoUrl.slice(1)}`
                    : photoUrl
                }
                alt={displayLabel}
                className="h-full w-full object-cover"
              />
            ) : (
              initials
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display truncate text-3xl font-bold tracking-tight text-[#06223b] dark:text-[#eaf6ff]">
                {displayLabel}
              </h1>
              {isAdmin && (
                <span className="inline-flex items-center gap-1 rounded-md bg-[#082947] px-2 py-0.5 text-[11px] font-extrabold tracking-wide text-[#ffea00] dark:bg-[#55b9f3] dark:text-[#051c31]">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  <span>ADMIN</span>
                </span>
              )}
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-xs font-semibold text-[#0c3b61] tabular-nums dark:text-[#9bc4e2]">
              <span className="truncate">{accountEmail}</span>
              <span aria-hidden="true">·</span>
              <span>{vaultItems.length} private</span>
              <span aria-hidden="true">·</span>
              <span>{bookmarksCount} bookmarks</span>
              <span aria-hidden="true">·</span>
              <span>{shortcutsCount} shortcuts</span>
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onLockVault}
            className="btn-3d btn-3d-primary inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-4 text-xs font-bold"
          >
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Lock Now</span>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="btn-3d btn-3d-surface inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-4 text-xs font-bold"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {isAdmin && onSaveSiteNotice && (
        <section
          aria-labelledby="admin-controls-heading"
          className="neu-inset-panel space-y-3 rounded-[24px] p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                id="admin-controls-heading"
                className="font-display flex items-center gap-2 text-lg font-bold text-[#06223b] dark:text-[#eaf6ff]"
              >
                <ShieldCheck className="h-4.5 w-4.5 text-[#082947] dark:text-[#55b9f3]" aria-hidden="true" />
                <span>Admin Controls</span>
              </h2>
              <p className="mt-0.5 text-xs font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
                Publish a live Home notice across all mobile &amp; PC users
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {onOpenAdminPanel && (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenAdminPanel('users')}
                    className="btn-3d btn-3d-surface min-h-[34px] cursor-pointer rounded-xl px-3 text-xs font-bold"
                  >
                    User Control
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenAdminPanel('credentials')}
                    className="btn-3d btn-3d-surface min-h-[34px] cursor-pointer rounded-xl px-3 text-xs font-bold"
                  >
                    Admin Login
                  </button>
                </>
              )}
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]">
                <input
                  type="checkbox"
                  checked={noticeEnabled}
                  onChange={(e) => setNoticeEnabled(e.target.checked)}
                  className="h-4 w-4 accent-[#082947]"
                />
                <span>Show on Home</span>
              </label>
            </div>
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSavingNotice(true);
              try {
                await onSaveSiteNotice({
                  noticeType: siteNotice?.noticeType || 'normal',
                  eventTitle: siteNotice?.eventTitle || '',
                  noticeText: noticeDraft,
                  noticeEnabled,
                });
              } finally {
                setSavingNotice(false);
              }
            }}
            className="flex flex-col gap-2.5 sm:flex-row"
          >
            <input
              type="text"
              value={noticeDraft}
              onChange={(e) => setNoticeDraft(e.target.value)}
              maxLength={240}
              placeholder="Write an announcement for Alosh Web users..."
              aria-label="Global Home announcement"
              className="input-recessed h-11 flex-1 rounded-xl px-3.5 text-sm font-medium focus:outline-none"
            />
            <button
              type="submit"
              disabled={savingNotice}
              className="btn-3d btn-3d-primary inline-flex h-11 shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-xl px-5 text-xs font-bold"
            >
              {savingNotice ? 'Saving...' : 'Publish Notice'}
            </button>
          </form>
        </section>
      )}

      {/* Private Encrypted Sites — strictly isolated to Personal tab */}
      <section aria-labelledby="personal-vault-heading" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="personal-vault-heading"
              className="font-display flex items-center gap-2 text-2xl font-bold text-[#06223b] dark:text-[#eaf6ff]"
            >
              <Lock className="h-5 w-5 text-[#082947] dark:text-[#55b9f3]" aria-hidden="true" />
              <span>Personal Sites</span>
            </h2>
            <p className="mt-0.5 text-xs font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
              Encrypted with your Personal password · Never shown on Home, Bookmarks, or History
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setChangePassOpen((v) => !v);
              setChangePassError(null);
            }}
            className="btn-3d btn-3d-surface inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-xs font-bold"
          >
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{changePassOpen ? 'Cancel' : 'Change Password'}</span>
          </button>
        </div>

        {changePassOpen && (
          <form
            onSubmit={handleChangePasswordSubmit}
            noValidate
            className="neu-inset-panel space-y-3 rounded-[22px] p-5"
          >
            <p className="text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]">
              Change Personal Vault Password (re-encrypts all saved private sites)
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                type="password"
                value={oldPass}
                onChange={(e) => setOldPass(e.target.value)}
                placeholder="Current password"
                aria-label="Current Personal password"
                className="input-recessed h-10 rounded-xl px-3 text-sm font-semibold focus:outline-none"
              />
              <input
                type="password"
                value={nextPass}
                onChange={(e) => setNextPass(e.target.value)}
                placeholder="New password"
                aria-label="New Personal password"
                className="input-recessed h-10 rounded-xl px-3 text-sm font-semibold focus:outline-none"
              />
              <input
                type="password"
                value={nextPassConfirm}
                onChange={(e) => setNextPassConfirm(e.target.value)}
                placeholder="Confirm new password"
                aria-label="Confirm new Personal password"
                className="input-recessed h-10 rounded-xl px-3 text-sm font-semibold focus:outline-none"
              />
            </div>
            {changePassError && (
              <p role="alert" className="text-xs font-bold text-[#991b1b] dark:text-amber-300">
                {changePassError}
              </p>
            )}
            <button
              type="submit"
              disabled={vaultBusy}
              className="btn-3d btn-3d-primary min-h-[40px] cursor-pointer rounded-xl px-5 text-xs font-bold"
            >
              {vaultBusy ? 'Updating...' : 'Save New Password'}
            </button>
          </form>
        )}

        <form
          onSubmit={handleAddPrivateLink}
          noValidate
          aria-label="Add private site by link"
          className="neu-inset-panel rounded-[22px] p-4"
        >
          <label
            htmlFor="vault-link-input"
            className="mb-2 block text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]"
          >
            Paste website or app link to save privately with its original logo
          </label>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative min-w-0 flex-1">
              <Link2
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#0c3b61] dark:text-[#9bc4e2]"
                aria-hidden="true"
              />
              <input
                id="vault-link-input"
                type="text"
                value={vaultLinkInput}
                onChange={(e) => {
                  setVaultLinkInput(e.target.value);
                  if (vaultLinkError) setVaultLinkError(null);
                }}
                placeholder="e.g. web.whatsapp.com or https://www.facebook.com"
                className="input-recessed h-11 w-full rounded-xl pr-3 pl-10 font-mono text-sm font-medium focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={addingLink}
              className="btn-3d btn-3d-primary inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-5 text-xs font-bold"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{addingLink ? 'Encrypting...' : 'Add Private'}</span>
            </button>
          </div>
          {vaultLinkError && (
            <p role="alert" className="mt-2 text-xs font-bold text-[#991b1b] dark:text-amber-300">
              {vaultLinkError}
            </p>
          )}
        </form>

        {vaultItems.length === 0 ? (
          <p className="border-t border-[#06223b]/15 pt-5 text-center text-xs font-semibold text-[#0c3b61] dark:border-[#eaf6ff]/12 dark:text-[#9bc4e2]">
            No private sites saved yet. Paste a link above — it stays encrypted behind your Personal password.
          </p>
        ) : (
          <ul className="divide-y divide-[#06223b]/15 border-t border-b border-[#06223b]/15 dark:divide-[#eaf6ff]/12 dark:border-[#eaf6ff]/12">
            {vaultItems.map((item) => {
              const openDirectly =
                !inAndroidApp && directOpenMode && isLikelyFrameBlocked(item.url);
              const rowInner = (
                <>
                  <SiteLogo url={item.url} label={item.title} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold text-[#06223b] hover:underline dark:text-[#eaf6ff]">
                      {item.title}
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 truncate text-xs text-[#0c3b61] dark:text-[#9bc4e2]">
                      <span className="truncate font-mono">{extractHostname(item.url)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="shrink-0 tabular-nums">{formatTimestamp(item.addedAt)}</span>
                    </div>
                  </div>
                </>
              );
              return (
              <li
                key={item.id}
                className="flex items-center justify-between gap-4 py-3.5"
              >
                {openDirectly ? (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
                  >
                    {rowInner}
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenVaultUrl(item.url, item.title)}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-3.5 text-left"
                  >
                    {rowInner}
                  </button>
                )}
                <div className="flex shrink-0 items-center gap-2">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    aria-label={`Open private site ${item.title} directly`}
                    className="btn-3d btn-3d-surface flex h-9 w-9 items-center justify-center rounded-xl"
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={() => onRemoveVaultItem(item.id)}
                    aria-label={`Delete private site ${item.title}`}
                    className="btn-press flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[#0c3b61] hover:bg-[#06223b]/10 hover:text-[#991b1b] dark:text-[#9bc4e2] dark:hover:bg-[#eaf6ff]/10 dark:hover:text-red-300"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
              );
            })}
          </ul>
        )}
      </section>

      <section
        aria-labelledby="privacy-security-heading"
        className="border-t border-[#06223b]/15 pt-8 dark:border-[#eaf6ff]/12"
      >
        <div className="flex items-start gap-3">
          <div className="glyph-3d flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="privacy-security-heading"
              className="font-display text-xl font-bold text-[#06223b] dark:text-[#eaf6ff]"
            >
              Privacy &amp; Security
            </h2>
            <p className="mt-1 text-xs leading-relaxed font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
              Your account data is protected by owner-only access rules (no admin read access). Personal Vault links are encrypted on your device before storing. Alosh Web never sees your Facebook, Messenger, WhatsApp, Instagram, or YouTube passwords.
            </p>
          </div>
        </div>

        <div className="mt-5 divide-y divide-[#06223b]/15 border-t border-[#06223b]/15 dark:divide-[#eaf6ff]/12 dark:border-[#eaf6ff]/12">
          <NeuToggleRow
            id="toggle-private-session"
            title="Private Session"
            description="Pause saving visited sites and searches to your history"
            checked={privacySettings.privateSession}
            onToggle={() =>
              onUpdatePrivacySetting('privateSession', !privacySettings.privateSession)
            }
          />
          <NeuToggleRow
            id="toggle-force-https"
            title="Force HTTPS Encryption"
            description="Automatically upgrade insecure http:// links to https://"
            checked={privacySettings.forceHttps}
            onToggle={() =>
              onUpdatePrivacySetting('forceHttps', !privacySettings.forceHttps)
            }
          />
          <NeuToggleRow
            id="toggle-strip-trackers"
            title="Strip Tracking Parameters"
            description="Remove fbclid, gclid, and utm tracking tags from URLs before opening"
            checked={privacySettings.stripTrackers}
            onToggle={() =>
              onUpdatePrivacySetting('stripTrackers', !privacySettings.stripTrackers)
            }
          />
          <NeuToggleRow
            id="toggle-safe-link"
            title="Safe-Link Warning"
            description="Warn before opening lookalike phishing domains, raw IP links, or @ spoofs"
            checked={privacySettings.safeLinkGuard}
            onToggle={() =>
              onUpdatePrivacySetting('safeLinkGuard', !privacySettings.safeLinkGuard)
            }
          />
          <NeuToggleRow
            id="toggle-direct-open"
            title="1-Tap Direct Open"
            description="Open Facebook, Google, YouTube, WhatsApp directly with one tap"
            checked={directOpenMode}
            onToggle={onToggleDirectOpenMode}
          />
          {!inAndroidApp && onOpenAndroidKit && (
            <div className="flex flex-wrap items-center justify-between gap-4 py-3.5">
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#06223b] dark:text-[#eaf6ff]">
                  Android App (APK) Build Kit
                </div>
                <p className="mt-0.5 text-xs font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
                  Build the native Android WebView app to browse Facebook, Messenger, WhatsApp &amp; YouTube inside Alosh Web
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenAndroidKit}
                className="btn-3d btn-3d-primary inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-4 text-xs font-bold"
              >
                <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Open APK Kit</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {onSetAccountPassword && (
        <section
          aria-labelledby="account-login-password-heading"
          className="border-t border-[#06223b]/15 pt-8 dark:border-[#eaf6ff]/12"
        >
          <div className="max-w-xl space-y-3">
            <h2
              id="account-login-password-heading"
              className="flex items-center gap-2 text-sm font-bold text-[#06223b] dark:text-[#eaf6ff]"
            >
              <KeyRound className="h-4 w-4 text-[#082947] dark:text-[#55b9f3]" aria-hidden="true" />
              <span>
                {hasPasswordProvider
                  ? 'Update Account Login Password'
                  : 'Set Account Login Password (for Email + Password Sign-In)'}
              </span>
            </h2>
            <p className="text-xs leading-relaxed font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
              {hasPasswordProvider
                ? `Change the login password for ${accountEmail} across any mobile or PC.`
                : `Signed in with Google? Link a login password to ${accountEmail} so you can also sign in with Email + Password from any mobile or PC.`}
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setAcctPassError(null);
                setAcctPassSaved(null);
                const errMsg = validateVaultPasswordPair(acctPass, acctPassConfirm);
                if (errMsg) {
                  setAcctPassError(errMsg);
                  return;
                }
                setAcctPassBusy(true);
                try {
                  const err = await onSetAccountPassword(acctPass);
                  if (err) {
                    setAcctPassError(err);
                  } else {
                    setAcctPass('');
                    setAcctPassConfirm('');
                    setAcctPassSaved('Account login password saved!');
                  }
                } finally {
                  setAcctPassBusy(false);
                }
              }}
              noValidate
              className="space-y-3 pt-1"
            >
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <input
                  type="password"
                  value={acctPass}
                  onChange={(e) => {
                    setAcctPass(e.target.value);
                    if (acctPassError) setAcctPassError(null);
                    if (acctPassSaved) setAcctPassSaved(null);
                  }}
                  placeholder="New login password (min 6 chars)"
                  aria-label="New account login password"
                  autoComplete="new-password"
                  className="input-recessed h-10 rounded-xl px-3 text-sm font-semibold focus:outline-none"
                />
                <input
                  type="password"
                  value={acctPassConfirm}
                  onChange={(e) => {
                    setAcctPassConfirm(e.target.value);
                    if (acctPassError) setAcctPassError(null);
                    if (acctPassSaved) setAcctPassSaved(null);
                  }}
                  placeholder="Confirm login password"
                  aria-label="Confirm account login password"
                  autoComplete="new-password"
                  className="input-recessed h-10 rounded-xl px-3 text-sm font-semibold focus:outline-none"
                />
              </div>
              {acctPassError && (
                <p role="alert" className="text-xs font-bold text-[#991b1b] dark:text-red-200">
                  {acctPassError}
                </p>
              )}
              {acctPassSaved && (
                <p role="status" className="text-xs font-bold text-[#06223b] dark:text-[#55b9f3]">
                  {acctPassSaved}
                </p>
              )}
              <button
                type="submit"
                disabled={acctPassBusy}
                className="btn-3d btn-3d-primary min-h-[40px] cursor-pointer rounded-xl px-5 text-xs font-bold"
              >
                {acctPassBusy
                  ? 'Saving...'
                  : hasPasswordProvider
                  ? 'Update Login Password'
                  : 'Set Login Password'}
              </button>
            </form>
          </div>
        </section>
      )}

      <section
        aria-labelledby="personal-profile-heading"
        className="border-t border-[#06223b]/15 pt-8 dark:border-[#eaf6ff]/12"
      >
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          <form onSubmit={handleSaveName} className="space-y-3">
            <h2
              id="personal-profile-heading"
              className="text-sm font-bold text-[#06223b] dark:text-[#eaf6ff]"
            >
              Profile Name
            </h2>
            <p className="text-xs font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
              Personalize your Alosh Web start page. Saved strictly to your account.
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              <input
                type="text"
                value={nameDraft}
                onChange={(e) => {
                  setNameDraft(e.target.value);
                  if (savedNotice) setSavedNotice(false);
                }}
                placeholder="Enter your name"
                aria-label="Display name"
                maxLength={32}
                className="input-recessed h-11 min-w-0 flex-1 rounded-xl px-3.5 text-sm font-semibold focus:outline-none"
              />
              <button
                type="submit"
                className="btn-3d btn-3d-primary inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-5 text-xs font-bold"
              >
                {savedNotice ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Saved</span>
                  </>
                ) : (
                  <span>Save</span>
                )}
              </button>
            </div>
          </form>

          <div className="space-y-5">
            <div>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#06223b] dark:text-[#eaf6ff]">
                    <Palette className="h-4 w-4 text-[#082947] dark:text-[#55b9f3]" aria-hidden="true" />
                    <span>Website Design Theme (৪টি সিস্টেম থিম)</span>
                  </h2>
                  <p className="mt-0.5 text-xs font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
                    Choose from 4 full-system website design themes
                  </p>
                </div>
                <div
                  role="group"
                  aria-label="Theme mode preference"
                  className="tray-3d inline-flex shrink-0 items-center gap-1 rounded-xl p-1"
                >
                  <button
                    type="button"
                    onClick={() => onSetTheme('light')}
                    aria-pressed={theme === 'light'}
                    className={`btn-3d inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-bold ${
                      theme === 'light'
                        ? 'btn-3d-segment-active'
                        : 'btn-3d-segment-idle'
                    }`}
                  >
                    <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Light</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetTheme('dark')}
                    aria-pressed={theme === 'dark'}
                    className={`btn-3d inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-bold ${
                      theme === 'dark'
                        ? 'btn-3d-segment-active'
                        : 'btn-3d-segment-idle'
                    }`}
                  >
                    <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Dark</span>
                  </button>
                </div>
              </div>

              <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {THEME_PRESET_OPTIONS.map((opt) => {
                  const isActive = (themePreset || 'sky') === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSetThemePreset?.(opt.id)}
                      className={`btn-3d flex flex-col items-start gap-1.5 rounded-xl p-2.5 text-left transition-all cursor-pointer ${
                        isActive
                          ? 'border-2 border-[#082947] bg-white/75 shadow-md dark:border-[#55b9f3] dark:bg-black/40'
                          : 'btn-3d-surface opacity-80 hover:opacity-100'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <div className="flex items-center">
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-black/20 shadow-xs"
                            style={{ backgroundColor: opt.primaryColor }}
                          />
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-black/20 shadow-xs -ml-1.5"
                            style={{ backgroundColor: opt.secondaryColor }}
                          />
                        </div>
                        {isActive && (
                          <span className="rounded-full bg-[#082947] p-0.5 text-white dark:bg-[#55b9f3] dark:text-[#051c31]">
                            <Check className="h-3 w-3" />
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-bold leading-tight line-clamp-1">
                        {opt.name}
                      </div>
                      <div className="text-[9px] font-medium opacity-75 line-clamp-1">
                        {opt.nameBn}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-[#06223b]/15 pt-5 dark:border-[#eaf6ff]/12">
              <div>
                <h2 className="text-sm font-bold text-[#06223b] dark:text-[#eaf6ff]">
                  Default View
                </h2>
                <p className="mt-0.5 text-xs font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
                  Preferred layout for opened sites
                </p>
              </div>
              <div
                role="group"
                aria-label="Default view mode preference"
                className="tray-3d inline-flex shrink-0 items-center gap-1 rounded-xl p-1"
              >
                <button
                  type="button"
                  onClick={() => onSetDefaultViewMode('mobile')}
                  aria-pressed={defaultViewMode === 'mobile'}
                  className={`btn-3d inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-bold ${
                    defaultViewMode === 'mobile'
                      ? 'btn-3d-segment-active'
                      : 'btn-3d-segment-idle'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Mobile</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSetDefaultViewMode('desktop')}
                  aria-pressed={defaultViewMode === 'desktop'}
                  className={`btn-3d inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-bold ${
                    defaultViewMode === 'desktop'
                      ? 'btn-3d-segment-active'
                      : 'btn-3d-segment-idle'
                  }`}
                >
                  <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Desktop</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="personal-history-heading"
        className="border-t border-[#06223b]/15 pt-8 dark:border-[#eaf6ff]/12"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="personal-history-heading"
              className="flex items-center gap-2 text-lg font-bold text-[#06223b] dark:text-[#eaf6ff]"
            >
              <Clock className="h-4.5 w-4.5 text-[#082947] dark:text-[#55b9f3]" aria-hidden="true" />
              <span>Recent History</span>
            </h2>
            <p className="mt-1 text-xs font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
              {history.length} recent {history.length === 1 ? 'visit' : 'visits'} (Personal Vault launches are excluded)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-56 sm:flex-none">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#0c3b61] dark:text-[#9bc4e2]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={historyQuery}
                onChange={(e) => setHistoryQuery(e.target.value)}
                placeholder="Filter history"
                aria-label="Filter history"
                className="input-recessed min-h-[42px] w-full rounded-xl pr-3 pl-10 text-sm font-medium focus:outline-none"
              />
            </div>
            {history.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="btn-3d btn-3d-danger-soft min-h-[42px] shrink-0 cursor-pointer whitespace-nowrap rounded-xl px-4 text-xs font-bold"
              >
                Clear History
              </button>
            )}
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <p className="border-t border-[#06223b]/15 pt-6 text-center text-xs font-semibold text-[#0c3b61] dark:border-[#eaf6ff]/12 dark:text-[#9bc4e2]">
            {history.length === 0
              ? 'Your browsing history is empty.'
              : 'No history items match your search.'}
          </p>
        ) : (
          <ul className="mt-5 divide-y divide-[#06223b]/15 border-t border-b border-[#06223b]/15 dark:divide-[#eaf6ff]/12 dark:border-[#eaf6ff]/12">
            {filteredHistory.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-4 py-3.5"
              >
                <button
                  type="button"
                  onClick={() => onOpenUrl(item.url, item.title)}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                >
                  <SiteLogo url={item.url} label={item.title} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold text-[#06223b] hover:underline dark:text-[#eaf6ff]">
                      {item.title}
                    </div>
                    <div className="mt-0.5 truncate font-mono text-xs text-[#0c3b61] dark:text-[#9bc4e2]">
                      {item.url}
                    </div>
                  </div>
                </button>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="hidden whitespace-nowrap text-xs font-medium text-[#0c3b61] tabular-nums sm:inline dark:text-[#9bc4e2]">
                    {formatTimestamp(item.visitedAt)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveHistoryItem(item.id)}
                    aria-label={`Remove ${item.title} from history`}
                    className="btn-press flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[#0c3b61] hover:bg-[#06223b]/10 hover:text-[#991b1b] dark:text-[#9bc4e2] dark:hover:bg-[#eaf6ff]/10 dark:hover:text-red-300"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 border-t border-[#06223b]/15 pt-6 dark:border-[#eaf6ff]/12">
        <div>
          <h2 className="text-sm font-bold text-[#06223b] dark:text-[#eaf6ff]">
            Account Data &amp; Shortcuts
          </h2>
          <p className="mt-0.5 text-xs font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
            Reset default tiles or erase all history, bookmarks, and private sites
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onResetShortcuts}
            className="btn-3d btn-3d-surface inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-4 text-xs font-bold"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Restore Defaults</span>
          </button>

          {confirmClearAll ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearAllData();
                  setNameDraft('');
                  setConfirmClearAll(false);
                }}
                className="btn-3d btn-3d-danger-soft min-h-[40px] cursor-pointer whitespace-nowrap rounded-xl px-4 text-xs font-bold"
              >
                Confirm Wipe
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                className="btn-3d btn-3d-surface min-h-[40px] cursor-pointer whitespace-nowrap rounded-xl px-3.5 text-xs font-bold"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              className="btn-3d btn-3d-danger-soft inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-4 text-xs font-bold"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear All Data</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
