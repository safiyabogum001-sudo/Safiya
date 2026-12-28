import { useState, type FormEvent } from 'react';
import { MoreVertical, Plus, RotateCw, Search, UserRound } from 'lucide-react';
import { isSafeAvatarUrl } from './ProfileSettingsModal';

export type AppTab = 'home' | 'bookmarks' | 'personal';

interface TopBarProps {
  onGoHome: () => void;
  urlInput: string;
  onUrlInputChange: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
  onNewTab: () => void;
  tabCount: number;
  onOpenTabs: () => void;
  onReload: () => void;
  profileName?: string;
  photoUrl?: string;
  accountEmail?: string;
  onOpenProfile?: () => void;
}

export function TopBar({
  onGoHome,
  urlInput,
  onUrlInputChange,
  onSubmit,
  onNewTab,
  tabCount,
  onOpenTabs,
  onReload,
  profileName = '',
  photoUrl = '',
  accountEmail = '',
  onOpenProfile,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const hasPhoto = isSafeAvatarUrl(photoUrl);
  const avatarInitial = (profileName || accountEmail || 'A').trim().charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-30 w-full border-b border-[#06223b]/15 bg-[#55b9f3]/95 px-2.5 py-2 backdrop-blur-md dark:border-[#eaf6ff]/12 dark:bg-[#0e2336]/95 sm:px-5">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-2">
        <button
          type="button"
          onClick={onGoHome}
          aria-label="Home"
          className="btn-press flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-[#06223b]/15 bg-white shadow-sm"
        >
          <img
            src={`${import.meta.env.BASE_URL}branding/app-logo.png`}
            alt=""
            className="h-full w-full object-contain"
          />
        </button>

        <form
          onSubmit={onSubmit}
          aria-label="Browser navigation bar"
          className="flex min-w-0 flex-1 items-center gap-2"
        >
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#0c3b61] dark:text-[#9bc4e2]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={urlInput}
              onChange={(event) => onUrlInputChange(event.target.value)}
              placeholder="Search or enter URL"
              aria-label="Search or enter URL"
              enterKeyHint="go"
              className="input-recessed h-10 w-full rounded-xl pr-3 pl-9 text-sm font-semibold focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={onNewTab}
            aria-label="New tab"
            title="New tab"
            className="btn-press flex h-10 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-[#06223b] dark:text-[#eaf6ff]"
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
          </button>
        </form>

        <button
          type="button"
          onClick={onOpenTabs}
          aria-label={`Open tabs (${tabCount})`}
          title="Open tabs"
          className="btn-press flex h-9 min-w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border-2 border-current px-1 text-xs font-extrabold"
        >
          {tabCount}
        </button>

        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="More options"
            aria-expanded={menuOpen}
            className="btn-press flex h-10 w-9 cursor-pointer items-center justify-center rounded-xl text-[#06223b] dark:text-[#eaf6ff]"
          >
            <MoreVertical className="h-5 w-5" aria-hidden="true" />
          </button>
          {menuOpen && (
            <div className="absolute top-full right-0 z-40 mt-1 min-w-48 overflow-hidden rounded-xl border border-[#06223b]/15 bg-[#55b9f3] p-1.5 shadow-xl dark:border-[#eaf6ff]/15 dark:bg-[#0e2336]">
              <button
                type="button"
                onClick={() => {
                  onReload();
                  setMenuOpen(false);
                }}
                className="flex min-h-10 w-full cursor-pointer items-center gap-2 rounded-lg px-3 text-left text-xs font-bold hover:bg-white/20"
              >
                <RotateCw className="h-4 w-4" aria-hidden="true" />
                <span>Reload page</span>
              </button>
              {onOpenProfile && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenProfile();
                    setMenuOpen(false);
                  }}
                  className="flex min-h-10 w-full cursor-pointer items-center gap-2 rounded-lg px-3 text-left text-xs font-bold hover:bg-white/20"
                >
                  {hasPhoto ? (
                    <img
                      src={
                        photoUrl.startsWith('/avatars/')
                          ? `${import.meta.env.BASE_URL}${photoUrl.slice(1)}`
                          : photoUrl
                      }
                      alt=""
                      className="h-5 w-5 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#082947] text-[10px] text-white">
                      {profileName || accountEmail ? avatarInitial : <UserRound className="h-3 w-3" />}
                    </span>
                  )}
                  <span>Profile settings</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
