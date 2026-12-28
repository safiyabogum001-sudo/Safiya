import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  KeyRound,
  LogOut,
  MailCheck,
  Moon,
  Palette,
  ShieldCheck,
  Sun,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { ThemeMode, ThemePreset } from '../utils/storage';
import { THEME_PRESET_OPTIONS } from '../utils/storage';
import { validateVaultPasswordPair } from '../utils/crypto';

function ThemeSelectorDropdown({
  themePreset,
  onSetThemePreset,
}: {
  themePreset?: ThemePreset;
  onSetThemePreset?: (preset: ThemePreset) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const currentPreset = THEME_PRESET_OPTIONS.find((p) => p.id === (themePreset || 'sky')) || THEME_PRESET_OPTIONS[0];

  return (
    <div className="neu-inset-panel space-y-3 rounded-2xl p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Palette className="h-4 w-4 text-[#082947] dark:text-[#55b9f3]" aria-hidden="true" />
          <div>
            <div className="text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]">
              Website Theme Preset (থিম চেঞ্জ বাটন)
            </div>
            <p className="text-[11px] font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
              Current: <span className="font-bold text-[#082947] dark:text-[#55b9f3]">{currentPreset.name}</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="btn-3d btn-3d-surface inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-bold"
        >
          <span>{expanded ? 'Hide Themes' : 'থিম লিস্ট খুলুন'}</span>
        </button>
      </div>

      {expanded && (
        <div className="grid grid-cols-2 gap-2 pt-2 sm:grid-cols-4">
          {THEME_PRESET_OPTIONS.map((opt) => {
            const isActive = (themePreset || 'sky') === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  onSetThemePreset?.(opt.id);
                  setExpanded(false);
                }}
                className={`btn-3d flex flex-col items-start gap-1.5 rounded-xl p-2.5 text-left transition-all cursor-pointer ${
                  isActive
                    ? 'border-2 border-[#082947] bg-white/85 shadow-md dark:border-[#55b9f3] dark:bg-black/50'
                    : 'btn-3d-surface opacity-85 hover:opacity-100'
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
                  {isActive && <CheckCircle2 className="h-3.5 w-3.5 text-[#082947] dark:text-[#55b9f3]" />}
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
      )}
    </div>
  );
}

export function isSafeAvatarUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (/^https:\/\//i.test(trimmed)) return true;
  if (/^\/avatars\/[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)$/i.test(trimmed)) return true;
  if (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed.length <= 65536;
  }
  return false;
}

export function normalizeAvatarInput(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  const studioAvatarMatch = trimmed.match(
    /^https:\/\/ais-(?:dev|pre)-[a-z0-9-]+\.[a-z0-9.-]+\/avatars\/([a-zA-Z0-9._-]+\.(?:jpg|jpeg|png|webp))$/i
  );
  if (studioAvatarMatch) {
    return `/avatars/${studioAvatarMatch[1]}`;
  }
  return trimmed;
}

function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        const size = 160;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable.'));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const compressed = canvas.toDataURL('image/jpeg', 0.78);
        if (compressed.length > 60000) {
          resolve(canvas.toDataURL('image/jpeg', 0.55));
        } else {
          resolve(compressed);
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

interface ProfileSettingsModalProps {
  open: boolean;
  onClose: () => void;
  accountEmail: string;
  emailVerified: boolean;
  isAdmin: boolean;
  profileName: string;
  photoUrl: string;
  theme: ThemeMode;
  onSetTheme: (theme: ThemeMode) => void;
  themePreset?: ThemePreset;
  onSetThemePreset?: (preset: ThemePreset) => void;
  hasPasswordProvider: boolean;
  onSaveProfile: (nextName: string, nextPhotoUrl: string) => Promise<void>;
  onChangePassword: (newPassword: string) => Promise<string | null>;
  onSendVerificationEmail: () => Promise<string | null>;
  onInstantVerifyGoogle: () => Promise<string | null>;
  onOpenAdminPanel?: (tab?: 'notice' | 'users' | 'credentials') => void;
  onSignOut: () => void;
}

export function ProfileSettingsModal({
  open,
  onClose,
  accountEmail,
  emailVerified,
  isAdmin,
  profileName,
  photoUrl,
  theme,
  onSetTheme,
  themePreset,
  onSetThemePreset,
  hasPasswordProvider,
  onSaveProfile,
  onChangePassword,
  onSendVerificationEmail,
  onInstantVerifyGoogle,
  onOpenAdminPanel,
  onSignOut,
}: ProfileSettingsModalProps) {
  const [nameDraft, setNameDraft] = useState(profileName);
  const [photoDraft, setPhotoDraft] = useState(photoUrl);
  const [imgBroken, setImgBroken] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [passBusy, setPassBusy] = useState(false);
  const [passErr, setPassErr] = useState<string | null>(null);
  const [passMsg, setPassMsg] = useState<string | null>(null);

  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setNameDraft(profileName);
    setPhotoDraft(normalizeAvatarInput(photoUrl));
    setImgBroken(false);
    setProfileMsg(null);
    setPassErr(null);
    setPassMsg(null);
    setVerifyMsg(null);
  }, [open, profileName, photoUrl]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const validPreview = isSafeAvatarUrl(photoDraft) && !imgBroken;
  const initials = (nameDraft || accountEmail || 'A').trim().charAt(0).toUpperCase();

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoBusy(true);
    setProfileMsg(null);
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      setPhotoDraft(dataUrl);
      setImgBroken(false);
    } catch {
      setProfileMsg('Could not read that image. Try another photo.');
    } finally {
      setPhotoBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSaveProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhoto = normalizeAvatarInput(photoDraft);
    if (cleanPhoto && !isSafeAvatarUrl(cleanPhoto)) {
      setProfileMsg('Use a gallery photo or an https:// image link.');
      return;
    }
    setProfileBusy(true);
    setProfileMsg(null);
    try {
      await onSaveProfile(nameDraft.trim().slice(0, 32), cleanPhoto);
      setPhotoDraft(cleanPhoto);
      setProfileMsg('Profile saved!');
    } finally {
      setProfileBusy(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassErr(null);
    setPassMsg(null);
    const err = validateVaultPasswordPair(newPass, confirmPass);
    if (err) {
      setPassErr(err);
      return;
    }
    setPassBusy(true);
    try {
      const resErr = await onChangePassword(newPass);
      if (resErr) {
        setPassErr(resErr);
      } else {
        setNewPass('');
        setConfirmPass('');
        setPassMsg('Login password updated!');
      }
    } finally {
      setPassBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#06223b]/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="neu-board max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-[28px] p-5 sm:rounded-[28px] sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#06223b]/15 pb-4 dark:border-[#eaf6ff]/12">
          <div className="flex items-center gap-2.5">
            <UserIcon className="h-5 w-5 text-[#082947] dark:text-[#55b9f3]" aria-hidden="true" />
            <h2
              id="profile-modal-title"
              className="font-display text-lg font-bold text-[#06223b] dark:text-[#eaf6ff]"
            >
              Profile Settings
            </h2>
            {isAdmin && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#082947] px-2 py-0.5 text-[10px] font-extrabold text-[#ffea00] dark:bg-[#55b9f3] dark:text-[#051c31]">
                ADMIN
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile settings"
            className="btn-3d btn-3d-surface flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-6">
          {/* Profile Photo & Name Form */}
          <form onSubmit={handleSaveProfileSubmit} className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 border-[#082947]/20 bg-[#082947] text-[#f2faff] dark:border-[#55b9f3]/30">
                {validPreview ? (
                  <img
                    src={
                      photoDraft.startsWith('/avatars/')
                        ? `${import.meta.env.BASE_URL}${photoDraft.slice(1)}`
                        : photoDraft
                    }
                    alt="Profile avatar preview"
                    onError={() => setImgBroken(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-2xl font-extrabold">
                    {initials}
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <div className="truncate text-xs font-bold text-[#0c3b61] dark:text-[#9bc4e2]">
                  {accountEmail}
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFilePick}
                    className="hidden"
                    id="avatar-file-upload"
                  />
                  <label
                    htmlFor="avatar-file-upload"
                    className="btn-3d btn-3d-surface inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-bold"
                  >
                    <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{photoBusy ? 'Loading...' : 'Upload Photo'}</span>
                  </label>
                  {isAdmin && onOpenAdminPanel && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAdminPanel('users');
                      }}
                      className="btn-3d btn-3d-primary inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-bold"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Admin Control</span>
                    </button>
                  )}
                  {photoDraft && (
                    <button
                      type="button"
                      onClick={() => setPhotoDraft('')}
                      className="btn-3d btn-3d-danger-soft inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-xl px-3 text-xs font-bold"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-modal-name"
                className="block text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]"
              >
                Display Name
              </label>
              <input
                id="profile-modal-name"
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                maxLength={32}
                placeholder="Enter your name"
                className="input-recessed mt-1.5 h-11 w-full rounded-xl px-3.5 text-sm font-semibold focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="profile-modal-photourl"
                className="block text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]"
              >
                Or Profile Image URL <span className="font-normal opacity-75">(optional)</span>
              </label>
              <input
                id="profile-modal-photourl"
                type="text"
                value={photoDraft.startsWith('data:') ? '' : photoDraft}
                onChange={(e) => {
                  setPhotoDraft(normalizeAvatarInput(e.target.value));
                  setImgBroken(false);
                }}
                placeholder="https://... or /avatars/sabuj-tree-avatar.jpg"
                className="input-recessed mt-1.5 h-10 w-full rounded-xl px-3.5 font-mono text-xs font-medium focus:outline-none"
              />
              <div className="mt-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPhotoDraft('/avatars/sabuj-tree-avatar.jpg');
                    setImgBroken(false);
                    setProfileMsg(null);
                  }}
                  className="btn-3d btn-3d-surface inline-flex min-h-[34px] cursor-pointer items-center gap-2 rounded-xl px-2.5 text-[11px] font-bold"
                >
                  <img
                    src={`${import.meta.env.BASE_URL}avatars/sabuj-tree-avatar.jpg`}
                    alt="Glowing Tree preset"
                    className="h-5 w-5 rounded-md object-cover"
                  />
                  <span>Use Glowing Tree Pic (256×256)</span>
                </button>
              </div>
            </div>

            {profileMsg && (
              <p role="status" className="text-xs font-bold text-[#06223b] dark:text-[#55b9f3]">
                {profileMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={profileBusy}
              className="btn-3d btn-3d-primary min-h-[42px] w-full cursor-pointer rounded-xl px-5 text-xs font-bold"
            >
              {profileBusy ? 'Saving Profile...' : 'Save Name & Photo'}
            </button>
          </form>

          {/* Theme Switcher inside Profile */}
          <div className="neu-inset-panel flex items-center justify-between gap-3 rounded-2xl p-4">
            <div>
              <div className="text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]">
                Theme Mode
              </div>
              <p className="mt-0.5 text-[11px] font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
                Switch between Light &amp; Dark theme
              </p>
            </div>
             <div
              role="group"
              aria-label="Profile theme switcher"
              className="tray-3d inline-flex shrink-0 items-center gap-1 rounded-xl p-1"
            >
              <button
                type="button"
                onClick={() => onSetTheme('light')}
                aria-pressed={theme === 'light'}
                className={`btn-3d inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-bold ${
                  theme === 'light' ? 'btn-3d-segment-active' : 'btn-3d-segment-idle'
                }`}
              >
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Light</span>
              </button>
              <button
                type="button"
                onClick={() => onSetTheme('dark')}
                aria-pressed={theme === 'dark'}
                className={`btn-3d inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-bold ${
                  theme === 'dark' ? 'btn-3d-segment-active' : 'btn-3d-segment-idle'
                }`}
              >
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Dark</span>
              </button>
            </div>
          </div>

          {/* Collapsible / Expandable Theme Change Button & List */}
          <ThemeSelectorDropdown
            themePreset={themePreset}
            onSetThemePreset={onSetThemePreset}
          />

          {/* Optional Email Verification Helper (never blocks app usage) */}
          {!emailVerified ? (
            <div className="neu-inset-panel space-y-2.5 rounded-2xl p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]">
                <MailCheck className="h-4 w-4 text-[#082947] dark:text-[#55b9f3]" aria-hidden="true" />
                <span>Email Verification (Optional)</span>
              </div>
              <p className="text-[11px] leading-relaxed font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
                Verification email taking too long? Verify instantly using Google for this Gmail, or resend the email link.
              </p>
              {verifyMsg && (
                <p role="status" className="text-[11px] font-bold text-[#06223b] dark:text-[#55b9f3]">
                  {verifyMsg}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={verifyBusy}
                  onClick={async () => {
                    setVerifyBusy(true);
                    setVerifyMsg(null);
                    try {
                      const msg = await onInstantVerifyGoogle();
                      setVerifyMsg(msg || 'Verified with Google!');
                    } finally {
                      setVerifyBusy(false);
                    }
                  }}
                  className="btn-3d btn-3d-primary min-h-[36px] flex-1 cursor-pointer rounded-xl px-3 text-xs font-bold"
                >
                  Verify Instantly with Google
                </button>
                <button
                  type="button"
                  disabled={verifyBusy}
                  onClick={async () => {
                    setVerifyBusy(true);
                    setVerifyMsg(null);
                    try {
                      const msg = await onSendVerificationEmail();
                      setVerifyMsg(msg || 'Verification email sent! Check Inbox & Spam.');
                    } finally {
                      setVerifyBusy(false);
                    }
                  }}
                  className="btn-3d btn-3d-surface min-h-[36px] cursor-pointer rounded-xl px-3 text-xs font-bold"
                >
                  Resend Email
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Email verified</span>
            </div>
          )}

          {/* Change / Link Account Password */}
          <form
            onSubmit={handlePasswordSubmit}
            noValidate
            className="space-y-3 border-t border-[#06223b]/15 pt-5 dark:border-[#eaf6ff]/12"
          >
            <h3 className="flex items-center gap-2 text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]">
              <KeyRound className="h-4 w-4 text-[#082947] dark:text-[#55b9f3]" aria-hidden="true" />
              <span>{hasPasswordProvider ? 'Change Login Password' : 'Set Login Password'}</span>
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <input
                type="password"
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="New password (min 6 chars)"
                autoComplete="new-password"
                className="input-recessed h-10 rounded-xl px-3 text-sm font-semibold focus:outline-none"
              />
              <input
                type="password"
                value={confirmPass}
                onChange={(e) => setConfirmPass(e.target.value)}
                placeholder="Confirm password"
                autoComplete="new-password"
                className="input-recessed h-10 rounded-xl px-3 text-sm font-semibold focus:outline-none"
              />
            </div>
            {passErr && (
              <p role="alert" className="text-xs font-bold text-[#991b1b] dark:text-red-200">
                {passErr}
              </p>
            )}
            {passMsg && (
              <p role="status" className="text-xs font-bold text-[#06223b] dark:text-[#55b9f3]">
                {passMsg}
              </p>
            )}
            <button
              type="submit"
              disabled={passBusy}
              className="btn-3d btn-3d-surface min-h-[40px] cursor-pointer rounded-xl px-4 text-xs font-bold"
            >
              {passBusy ? 'Updating...' : hasPasswordProvider ? 'Update Password' : 'Set Password'}
            </button>
          </form>

          {/* Footer actions */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#06223b]/15 pt-4 dark:border-[#eaf6ff]/12">
            {isAdmin && onOpenAdminPanel ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAdminPanel('users');
                }}
                className="btn-3d btn-3d-primary inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl px-4 text-xs font-bold"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Admin Control</span>
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={() => {
                onClose();
                onSignOut();
              }}
              className="btn-3d btn-3d-danger-soft inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl px-4 text-xs font-bold"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
