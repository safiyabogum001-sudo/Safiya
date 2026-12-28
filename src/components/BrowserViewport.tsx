import {
  AlertTriangle,
  ExternalLink,
  Home,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  extractHostname,
  extractYouTubeEmbedUrl,
  getEmbedFriendlyUrl,
  isLikelyFrameBlocked,
  type UserAgentMode,
} from '../utils/browser';
import type { SecurityAssessment } from '../utils/security';
import { SiteLogo } from './SiteLogo';

interface BrowserViewportProps {
  url: string;
  title: string;
  userAgentMode: UserAgentMode;
  forceEmbed: boolean;
  reloadToken: number;
  isBookmarked: boolean;
  isPrivateLaunch: boolean;
  directOpenMode: boolean;
  security: SecurityAssessment;
  removedTrackersCount: number;
  upgradedHttps: boolean;
  warningDismissed: boolean;
  onDismissWarning: () => void;
  onBackToSafety: () => void;
  onToggleBookmark: () => void;
  onSaveToPersonal: () => void;
  onToggleForceEmbed: () => void;
  onToggleDirectOpenMode: () => void;
  onOpenAndroidKit?: () => void;
  onCopyUrl: () => void;
  onSwitchUserAgent: (mode: UserAgentMode) => void;
  onLoadDone: () => void;
}

export function BrowserViewport({
  url,
  title,
  forceEmbed,
  reloadToken,
  directOpenMode,
  security,
  warningDismissed,
  onDismissWarning,
  onBackToSafety,
  onToggleForceEmbed,
  onToggleDirectOpenMode,
  onOpenAndroidKit,
  onLoadDone,
}: BrowserViewportProps) {
  const hostname = extractHostname(url);
  const ytEmbed = extractYouTubeEmbedUrl(url);
  const isLocalFile = url.startsWith('content://') || url.startsWith('file://') || url.startsWith('blob:');
  const frameBlocked = !ytEmbed && !isLocalFile && isLikelyFrameBlocked(url);
  const showWarningInterstitial =
    security.level === 'caution' && !warningDismissed;
  const showLauncherCard = !showWarningInterstitial && (frameBlocked || isLocalFile) && !forceEmbed;
  const embedSrc = getEmbedFriendlyUrl(url);

  return (
    <section
      aria-label="Active webpage viewer"
      className="flex min-h-[calc(100dvh-112px)] w-full flex-col bg-white dark:bg-[#081521]"
    >
      {showWarningInterstitial ? (
        <div className="flex flex-1 flex-col items-center justify-center bg-[#55b9f3] px-5 py-8 text-center dark:bg-[#0e2336]">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#991b1b] text-white shadow-lg">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-display mt-3.5 text-xl font-bold text-[#06223b] dark:text-[#eaf6ff]">
            Safety Warning for {hostname}
          </h2>
          <ul className="mt-3 max-w-md space-y-1.5 text-left text-xs font-semibold text-[#06223b] dark:text-[#eaf6ff]">
            {security.reasons.map((reason) => (
              <li key={reason} className="flex items-start gap-2">
                <ShieldAlert
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#991b1b] dark:text-amber-300"
                  aria-hidden="true"
                />
                <span>{reason}</span>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onBackToSafety}
              className="btn-3d btn-3d-primary inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-5 text-xs font-bold"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Back to Safety</span>
            </button>
            <button
              type="button"
              onClick={onDismissWarning}
              className="btn-3d btn-3d-danger-soft inline-flex min-h-[42px] cursor-pointer items-center whitespace-nowrap rounded-xl px-4 text-xs font-bold"
            >
              Proceed Anyway
            </button>
          </div>
        </div>
      ) : showLauncherCard ? (
        <div className="flex flex-1 flex-col items-center justify-center bg-[#55b9f3] px-5 py-8 text-center dark:bg-[#0e2336]">
          <SiteLogo url={url} label={title} size="lg" />
          <h2 className="font-display mt-3.5 text-2xl font-bold text-[#06223b] dark:text-[#eaf6ff]">
            {isLocalFile ? title : title}
          </h2>
          <p className="mt-0.5 max-w-full truncate font-mono text-[11px] font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
            {url}
          </p>

          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="btn-3d btn-3d-primary mt-5 inline-flex min-h-[48px] w-full max-w-xs items-center justify-center gap-2 whitespace-nowrap rounded-2xl px-6 text-sm font-bold"
          >
            <span>{isLocalFile ? 'Open / Download File' : `Open ${title} Now`}</span>
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            {!isLocalFile && (
              <button
                type="button"
                onClick={onToggleForceEmbed}
                className="btn-3d btn-3d-surface inline-flex min-h-[38px] cursor-pointer items-center whitespace-nowrap rounded-xl px-3.5 text-xs font-bold"
              >
                Try In-App Frame
              </button>
            )}
            <button
              type="button"
              onClick={onBackToSafety}
              className="btn-3d btn-3d-surface inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-xs font-bold"
            >
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Home</span>
            </button>
          </div>

          <p className="mt-4 max-w-md text-[11px] leading-relaxed font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
            {isLocalFile
              ? 'Local storage files or device downloads open directly via your device file manager.'
              : `${hostname} blocks web iframes for login security. Opening directly uses no-referrer protection.`}
          </p>

          <button
            type="button"
            onClick={onToggleDirectOpenMode}
            aria-pressed={directOpenMode}
            className="btn-press mt-3 inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-bold text-[#06223b] underline underline-offset-4 dark:text-[#55b9f3]"
          >
            <span>
              {directOpenMode
                ? '1-Tap Direct Open is ON (tap to turn off)'
                : 'Enable 1-Tap Direct Open for all shortcuts'}
            </span>
          </button>

          {onOpenAndroidKit && (
            <button
              type="button"
              onClick={onOpenAndroidKit}
              className="btn-press mt-2 inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-bold text-[#0c3b61] underline underline-offset-4 dark:text-[#9bc4e2]"
            >
              <span>Want it inside the app? Get Android APK Kit</span>
            </button>
          )}
        </div>
      ) : (
        <div
          className={`flex flex-1 flex-col ${
            ytEmbed ? 'items-center justify-center bg-black' : 'bg-white dark:bg-[#081521]'
          }`}
        >
          <iframe
            key={`${embedSrc}-${reloadToken}`}
            title={`Browser preview of ${title}`}
            src={embedSrc}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen={Boolean(ytEmbed)}
            referrerPolicy="no-referrer"
            onLoad={onLoadDone}
            className={
              ytEmbed
                ? 'aspect-video w-full max-w-5xl border-0 bg-black'
                : 'block h-[calc(100dvh-112px)] w-full flex-1 border-0 bg-white'
            }
          />
        </div>
      )}
    </section>
  );
}
