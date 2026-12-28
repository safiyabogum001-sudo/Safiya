import {
  AlertTriangle,
  Calendar,
  EyeOff,
  KeyRound,
  Lock,
  Megaphone,
  Plus,
  QrCode,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Users,
  Zap,
} from 'lucide-react';
import type { ShortcutItem } from '../utils/storage';
import type { SiteNoticeRecord } from '../services/userData';
import {
  extractHostname,
  isAndroidWebView,
  isLikelyFrameBlocked,
} from '../utils/browser';
import { SiteLogo } from './SiteLogo';
import { VpnToolbar } from './VpnToolbar';

interface HomeViewProps {
  profileName?: string;
  isAdmin?: boolean;
  siteNotice?: SiteNoticeRecord | null;
  privateSession: boolean;
  directOpenMode?: boolean;
  shortcuts: ShortcutItem[];
  onOpenUrl: (url: string, title?: string) => void;
  onAddShortcutClick: () => void;
  onDeleteShortcut: (id: string) => void;
  onResetShortcuts: () => void;
  onOpenAndroidKit?: () => void;
  onOpenQrModal?: () => void;
  onOpenPersonal?: () => void;
  onOpenAdminPanel?: (tab: 'notice' | 'users' | 'credentials') => void;
}

export function HomeView({
  profileName,
  isAdmin = false,
  siteNotice = null,
  privateSession,
  directOpenMode = false,
  shortcuts,
  onOpenUrl,
  onAddShortcutClick,
  onDeleteShortcut,
  onResetShortcuts,
  onOpenAndroidKit,
  onOpenQrModal,
  onOpenPersonal,
  onOpenAdminPanel,
}: HomeViewProps) {
  const hasCustomShortcuts = shortcuts.some((s) => !s.isDefault) || shortcuts.length < 6;
  const inAndroidApp = isAndroidWebView();

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
      <div className="lg:col-span-8">
        <section
          aria-label="Private browser status"
          className="mb-6 grid gap-2.5 rounded-[22px] border border-[#06223b]/10 bg-white/20 p-3 sm:grid-cols-2 sm:rounded-[24px] dark:border-[#eaf6ff]/10 dark:bg-[#081827]/25"
        >
          <div className="flex items-center gap-3 rounded-2xl px-2 py-1.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#082947] text-[#55b9f3] shadow-md dark:bg-[#55b9f3] dark:text-[#051c31]">
              <EyeOff className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-extrabold text-[#06223b] dark:text-[#eaf6ff]">
                Private browsing
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
                {privateSession ? 'Session history is off' : 'History stays in Personal'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl px-2 py-1.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#082947] text-[#ffea00] shadow-md dark:bg-[#55b9f3] dark:text-[#051c31]">
              <Zap className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-extrabold text-[#06223b] dark:text-[#eaf6ff]">
                Fast start
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
                Cached app shell loads faster
              </p>
            </div>
          </div>
        </section>
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-balance text-2xl font-bold tracking-tight text-[#06223b] sm:text-4xl dark:text-[#eaf6ff]">
              {profileName ? `Welcome back, ${profileName}` : 'Welcome back'}
            </h1>
            {isAdmin && (
              <button
                type="button"
                onClick={() => onOpenAdminPanel?.('users')}
                className="btn-press inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#082947] px-2.5 py-1 text-[11px] font-extrabold tracking-wide text-[#ffea00] dark:bg-[#55b9f3] dark:text-[#051c31]"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>ADMIN</span>
              </button>
            )}
          </div>
          <p className="font-display mt-1.5 text-xl font-extrabold tracking-tight text-[#06223b] sm:text-3xl dark:text-[#eaf6ff]">
            Enjoy{' '}
            <span className="alosh-gallery-animated">
              &ldquo;Alosh132 Gallery&rdquo;
            </span>
          </p>

          {isAdmin && onOpenAdminPanel && (
            <div className="neu-inset-panel mt-4 flex flex-wrap items-center gap-2 rounded-2xl p-3">
              <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#06223b] dark:text-[#eaf6ff]">
                <ShieldCheck className="h-4 w-4 text-[#082947] dark:text-[#55b9f3]" aria-hidden="true" />
                <span>Admin Controls:</span>
              </span>
              <button
                type="button"
                onClick={() => onOpenAdminPanel('notice')}
                className="btn-3d btn-3d-surface inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-bold"
              >
                <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Emergency Notice</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenAdminPanel('users')}
                className="btn-3d btn-3d-primary inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-bold"
              >
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                <span>User Approval &amp; Delete</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenAdminPanel('credentials')}
                className="btn-3d btn-3d-surface inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-bold"
              >
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Admin Login</span>
              </button>
            </div>
          )}
        </div>

        {siteNotice?.noticeEnabled && (siteNotice.noticeText || siteNotice.eventTitle) && (
          <div
            role={siteNotice.noticeType === 'emergency' ? 'alert' : 'note'}
            className={`mb-6 flex items-start gap-3 rounded-2xl px-4 py-3.5 text-xs font-bold ${
              siteNotice.noticeType === 'emergency'
                ? 'border-2 border-[#991b1b]/50 bg-[#fee2e2] text-[#7f1d1d] shadow-md dark:border-red-400/50 dark:bg-red-950/75 dark:text-red-100'
                : siteNotice.noticeType === 'event'
                ? 'border-2 border-[#082947]/25 bg-[#ffea00]/90 text-[#06223b] shadow-md dark:border-[#55b9f3]/50 dark:bg-[#082947] dark:text-[#ffea00]'
                : 'neu-inset-panel text-[#06223b] dark:text-[#eaf6ff]'
            }`}
          >
            {siteNotice.noticeType === 'emergency' ? (
              <AlertTriangle className="mt-0.5 h-4.5 w-4.5 shrink-0" aria-hidden="true" />
            ) : siteNotice.noticeType === 'event' ? (
              <Calendar className="mt-0.5 h-4.5 w-4.5 shrink-0" aria-hidden="true" />
            ) : (
              <Megaphone
                className="mt-0.5 h-4 w-4 shrink-0 text-[#082947] dark:text-[#55b9f3]"
                aria-hidden="true"
              />
            )}
            <div className="min-w-0 flex-1 space-y-0.5">
              {siteNotice.eventTitle && (
                <div className="text-[13px] font-extrabold tracking-tight">
                  {siteNotice.noticeType === 'emergency'
                    ? `EMERGENCY: ${siteNotice.eventTitle}`
                    : siteNotice.eventTitle}
                </div>
              )}
              {siteNotice.noticeText && (
                <p className="leading-relaxed font-semibold">{siteNotice.noticeText}</p>
              )}
            </div>
          </div>
        )}

        <section aria-labelledby="shortcuts-heading">
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2
              id="shortcuts-heading"
              className="text-sm font-bold text-[#06223b] dark:text-[#eaf6ff]"
            >
              Quick Shortcuts
            </h2>
            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
              {hasCustomShortcuts && (
                <button
                  type="button"
                  onClick={onResetShortcuts}
                  className="btn-press inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-[#0c3b61] hover:text-[#06223b] dark:text-[#9bc4e2] dark:hover:text-[#eaf6ff]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Restore Defaults</span>
                </button>
              )}
              {onOpenQrModal && (
                <button
                  type="button"
                  onClick={onOpenQrModal}
                  className="btn-3d btn-3d-surface inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-bold"
                >
                  <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>QR Code</span>
                </button>
              )}
              <button
                type="button"
                onClick={onAddShortcutClick}
                className="btn-3d btn-3d-surface inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-1.5 text-xs font-bold"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Shortcut</span>
              </button>
            </div>
          </div>

          <div
            data-testid="shortcuts-grid"
            className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5"
          >
            {shortcuts.map((item) => {
              const openDirectly =
                !inAndroidApp && directOpenMode && isLikelyFrameBlocked(item.url);
              const tileInner = (
                <>
                  <SiteLogo
                    url={item.url}
                    label={item.label}
                    fallbackGlyph={item.glyph}
                    size="md"
                  />
                  <div className="mt-3.5 w-full sm:mt-4">
                    <div className="truncate text-sm font-bold text-[#06223b] dark:text-[#eaf6ff]">
                      {item.label}
                    </div>
                    <div className="truncate text-xs font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
                      {openDirectly ? '1-Tap direct' : item.note || extractHostname(item.url)}
                    </div>
                  </div>
                </>
              );

              return (
              <div
                key={item.id}
                className="card-3d group relative flex flex-col rounded-[22px] sm:rounded-[24px]"
              >
                {openDirectly ? (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="flex min-h-[112px] w-full flex-col items-start justify-between rounded-[22px] p-4 text-left sm:min-h-[120px] sm:rounded-[24px] sm:p-5"
                  >
                    {tileInner}
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenUrl(item.url, item.label)}
                    className="flex min-h-[112px] w-full cursor-pointer flex-col items-start justify-between rounded-[22px] p-4 text-left sm:min-h-[120px] sm:rounded-[24px] sm:p-5"
                  >
                    {tileInner}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onDeleteShortcut(item.id)}
                  aria-label={`Delete ${item.label} shortcut`}
                  className="btn-press absolute top-3 right-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#0c3b61] opacity-100 hover:bg-[#06223b]/10 hover:text-[#991b1b] sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 dark:text-[#9bc4e2] dark:hover:bg-[#eaf6ff]/10 dark:hover:text-red-300"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              );
            })}
          </div>
        </section>

        {/* 1.1.1.1 VPN setup box right under shortcuts / main content */}
        <div className="mt-8">
          <div className="rounded-[24px] bg-white/95 p-1.5 shadow-[0_10px_25px_rgba(6,34,59,0.12)] backdrop-blur-md dark:bg-[#081827]/95">
            <VpnToolbar />
          </div>
        </div>
      </div>

      <aside className="flex flex-col gap-6 lg:col-span-4 lg:border-l lg:border-[#06223b]/15 lg:pl-8 dark:lg:border-[#eaf6ff]/12">
        <section aria-labelledby="recent-history-heading">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2
              id="recent-history-heading"
              className="flex items-center gap-2 text-sm font-bold text-[#06223b] dark:text-[#eaf6ff]"
            >
              <Lock className="h-4 w-4 text-[#082947] dark:text-[#55b9f3]" aria-hidden="true" />
              <span>Recent History</span>
            </h2>
            <span className="text-[11px] font-bold text-[#0c3b61] dark:text-[#9bc4e2]">
              Locked
            </span>
          </div>
          <div className="neu-inset-panel space-y-3 rounded-2xl p-4">
            <p className="text-xs leading-relaxed font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
              {privateSession
                ? 'Private Session is active — visits are not saved right now.'
                : 'Your Recent History is private and kept inside the Personal tab behind your password.'}
            </p>
            {onOpenPersonal && (
              <button
                type="button"
                onClick={onOpenPersonal}
                className="btn-3d btn-3d-surface inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl px-4 text-xs font-bold"
              >
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Open Personal History</span>
              </button>
            )}
          </div>
        </section>

        {!inAndroidApp && onOpenAndroidKit && (
          <section className="border-t border-[#06223b]/15 pt-5 dark:border-[#eaf6ff]/12">
            <h3 className="text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]">
              Browse Social Apps Inside Alosh Web
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
              Web browsers block Facebook, Messenger, WhatsApp &amp; YouTube inside iframes for login safety — so shortcuts open directly in 1 tap here. Use the Alosh Web Android APK to browse them inside the app.
            </p>
            <button
              type="button"
              onClick={onOpenAndroidKit}
              className="btn-3d btn-3d-surface mt-3 inline-flex min-h-[38px] cursor-pointer items-center rounded-xl px-4 text-xs font-bold"
            >
              Get Android App Kit
            </button>
          </section>
        )}
      </aside>
    </div>
  );
}
