import { isSafeAvatarUrl } from './ProfileSettingsModal';

export type AppTab = 'home' | 'bookmarks' | 'personal';

interface TopBarProps {
  onGoHome: () => void;
  profileName?: string;
  photoUrl?: string;
  accountEmail?: string;
  onOpenProfile?: () => void;
}

export function TopBar({
  onGoHome,
  profileName = '',
  photoUrl = '',
  accountEmail = '',
  onOpenProfile,
}: TopBarProps) {
  const hasPhoto = isSafeAvatarUrl(photoUrl);
  const avatarInitial = (profileName || accountEmail || 'A').trim().charAt(0).toUpperCase();

  return (
    <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-3 pt-2.5 pb-1 sm:px-6 sm:pt-4 sm:pb-2">
      <button
        type="button"
        onClick={onGoHome}
        aria-label="Browser Alosh132 Web Home"
        className="btn-press group relative flex shrink-0 cursor-pointer items-center overflow-hidden rounded-2xl border border-[#55b9f3]/35 bg-[#081827] px-2.5 py-1.5 shadow-[inset_0_2px_4px_rgba(0,0,0,0.45),0_3px_10px_rgba(6,34,59,0.22)] transition-all hover:scale-[1.02] sm:px-3.5 sm:py-2"
      >
        <img
          src={`${import.meta.env.BASE_URL}branding/alosh132-header-logo.png`}
          alt="Browser Alosh132 Web"
          className="h-9 w-auto max-w-[190px] object-contain sm:h-12 sm:max-w-[240px] md:h-14 md:max-w-none"
        />
      </button>

      {onOpenProfile && (
        <button
          type="button"
          onClick={onOpenProfile}
          aria-label="Open profile settings"
          title={profileName || accountEmail || 'Profile Settings'}
          className="btn-press relative flex h-[72px] w-[72px] shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border-2 border-[#082947]/25 bg-[#082947] text-2xl font-extrabold text-[#f2faff] shadow-md transition-transform hover:scale-[1.03] sm:h-20 sm:w-20 sm:text-3xl dark:border-[#55b9f3]/45 dark:bg-[#55b9f3] dark:text-[#051c31]"
        >
          {hasPhoto ? (
            <img
              src={
                photoUrl.startsWith('/avatars/')
                  ? `${import.meta.env.BASE_URL}${photoUrl.slice(1)}`
                  : photoUrl
              }
              alt={profileName || 'User profile'}
              className="h-full w-full object-cover"
            />
          ) : (
            <span>{avatarInitial}</span>
          )}
        </button>
      )}
    </div>
  );
}
