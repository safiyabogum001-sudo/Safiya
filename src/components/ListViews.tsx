import { useState } from 'react';
import {
  Bookmark,
  Code2,
  DollarSign,
  ExternalLink,
  FolderOpen,
  Globe,
  Link2,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { BookmarkItem } from '../utils/storage';
import {
  extractHostname,
  formatTimestamp,
  isAndroidWebView,
  isLikelyFrameBlocked,
} from '../utils/browser';
import { SiteLogo } from './SiteLogo';
import { CURATED_BOOKMARK_FOLDERS, type CuratedFolder } from '../utils/curatedBookmarks';
import { CodeTesterModal } from './CodeTesterModal';
import { EarningCheckerModal } from './EarningCheckerModal';
import { SocialChannelCheckerModal } from './SocialChannelCheckerModal';

interface BookmarksViewProps {
  bookmarks: BookmarkItem[];
  directOpenMode?: boolean;
  onAddBookmarkByLink: (rawUrl: string) => string | null;
  onOpenUrl: (url: string, title?: string) => void;
  onRemoveBookmark: (id: string) => void;
  onToast: (msg: string) => void;
}

export function BookmarksView({
  bookmarks,
  directOpenMode = false,
  onAddBookmarkByLink,
  onOpenUrl,
  onRemoveBookmark,
  onToast,
}: BookmarksViewProps) {
  const [linkInput, setLinkInput] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [codeTesterOpen, setCodeTesterOpen] = useState(false);
  const [earningModalPlatform, setEarningModalPlatform] = useState<'youtube' | 'facebook' | 'tiktok' | null>(null);
  const inAndroidApp = isAndroidWebView();

  const filtered = bookmarks.filter(
    (b) =>
      b.title.toLowerCase().includes(query.toLowerCase()) ||
      b.url.toLowerCase().includes(query.toLowerCase())
  );

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const err = onAddBookmarkByLink(linkInput);
    if (err) {
      setLinkError(err);
      return;
    }
    setLinkError(null);
    setLinkInput('');
  };

  const [activeSocialCheckerPlatform, setActiveSocialCheckerPlatform] = useState<'youtube' | 'facebook' | 'tiktok' | null>(null);

  const handleSpecialItemClick = (folderId: string, itemLabel: string, itemUrl: string) => {
    if (folderId === 'mobile-dev' && itemLabel.includes('CodePen')) {
      setCodeTesterOpen(true);
      return;
    }
    if (folderId === 'social-media-tool') {
      const lower = itemLabel.toLowerCase();
      if (lower.includes('youtube')) {
        setActiveSocialCheckerPlatform('youtube');
        return;
      }
      if (lower.includes('facebook') || lower.includes('meta') || lower.includes('business')) {
        setActiveSocialCheckerPlatform('facebook');
        return;
      }
      if (lower.includes('tiktok')) {
        setActiveSocialCheckerPlatform('tiktok');
        return;
      }
    }
    onOpenUrl(itemUrl, itemLabel);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#06223b] dark:text-[#eaf6ff]">
            Bookmarks & Curated Gallery
          </h1>
          <p className="mt-1 text-sm font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
            {bookmarks.length} personal {bookmarks.length === 1 ? 'bookmark' : 'bookmarks'} · Autocratic folders below
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setCodeTesterOpen(true)}
            className="btn-3d btn-3d-primary inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl px-4 text-xs font-bold"
          >
            <Code2 className="h-4 w-4 text-[#ffea00]" aria-hidden="true" />
            <span>Open Code Tester & Sandbox</span>
          </button>

          {bookmarks.length > 0 && (
            <div className="relative w-full sm:w-52">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#0c3b61] dark:text-[#9bc4e2]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter bookmarks"
                aria-label="Filter bookmarks"
                className="input-recessed min-h-[40px] w-full rounded-xl pr-3 pl-10 text-sm font-medium focus:outline-none"
              />
            </div>
          )}
        </div>
      </div>

      {/* Curated Autocratic Folders */}
      <section aria-labelledby="curated-folders-heading" className="space-y-6">
        <h2
          id="curated-folders-heading"
          className="font-display text-lg font-bold text-[#06223b] dark:text-[#eaf6ff]"
        >
          Curated Tool Galleries & Development Hubs
        </h2>

        <div className="space-y-6">
          {CURATED_BOOKMARK_FOLDERS.map((folder: CuratedFolder) => (
            <div
              key={folder.id}
              className="neu-board rounded-[24px] p-4.5 sm:p-6"
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#06223b]/12 pb-3 dark:border-[#eaf6ff]/10">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#082947] text-[#ffea00] shadow-md dark:bg-[#55b9f3] dark:text-[#051c31]">
                    <FolderOpen className="h-4.5 w-4.5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold capitalize text-[#06223b] dark:text-[#eaf6ff]">
                      {folder.title}
                    </h3>
                    <p className="text-[11px] font-semibold text-[#0c3b61] dark:text-[#9bc4e2]">
                      {folder.description}
                    </p>
                  </div>
                </div>

                {folder.id === 'social-media-tool' && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEarningModalPlatform('youtube')}
                      className="btn-3d btn-3d-surface inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-xl px-3 text-[11px] font-bold text-red-600 dark:text-red-300"
                    >
                      <DollarSign className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>YouTube Earning Check</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEarningModalPlatform('facebook')}
                      className="btn-3d btn-3d-surface inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-xl px-3 text-[11px] font-bold text-blue-600 dark:text-blue-300"
                    >
                      <DollarSign className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Facebook Check</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEarningModalPlatform('tiktok')}
                      className="btn-3d btn-3d-surface inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-xl px-3 text-[11px] font-bold text-[#06223b] dark:text-[#55b9f3]"
                    >
                      <DollarSign className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>TikTok Check</span>
                    </button>
                  </div>
                )}

                {folder.id === 'mobile-dev' && (
                  <button
                    type="button"
                    onClick={() => setCodeTesterOpen(true)}
                    className="btn-3d btn-3d-primary inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-xl px-3 text-[11px] font-bold"
                  >
                    <Code2 className="h-3.5 w-3.5 text-[#ffea00]" aria-hidden="true" />
                    <span>Open Code Sandbox Tester</span>
                  </button>
                )}
              </div>

              {/* Grid with 5 items per row on desktop */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 sm:gap-4">
                {folder.items.map((item) => {
                  const openDirectly =
                    !inAndroidApp && directOpenMode && isLikelyFrameBlocked(item.url);
                  const cardContent = (
                    <>
                      <SiteLogo
                        url={item.url}
                        label={item.label}
                        fallbackGlyph={item.glyph}
                        size="md"
                      />
                      <div className="mt-3 w-full">
                        <div className="truncate text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]">
                          {item.label}
                        </div>
                        <div className="mt-0.5 truncate font-mono text-[10px] text-[#0c3b61] dark:text-[#9bc4e2]">
                          {extractHostname(item.url)}
                        </div>
                      </div>
                    </>
                  );

                  return (
                    <button
                      key={item.url}
                      type="button"
                      onClick={() => handleSpecialItemClick(folder.id, item.label, item.url)}
                      className="card-3d btn-press flex w-full cursor-pointer flex-col items-center justify-between rounded-2xl p-3.5 text-center transition-all hover:-translate-y-0.5"
                    >
                      {cardContent}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Personal Bookmarks Section */}
      <section aria-labelledby="personal-bookmarks-heading" className="neu-board rounded-[24px] p-4.5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-4 border-b border-[#06223b]/12 pb-3 dark:border-[#eaf6ff]/10">
          <h2
            id="personal-bookmarks-heading"
            className="font-display text-lg font-bold text-[#06223b] dark:text-[#eaf6ff]"
          >
            Personal Bookmarks
          </h2>
          <span className="inline-flex items-center rounded-lg bg-[#082947]/10 px-2.5 py-0.5 text-xs font-bold text-[#06223b] dark:bg-[#55b9f3]/15 dark:text-[#eaf6ff]">
            {bookmarks.length} saved
          </span>
        </div>

        <form
          onSubmit={handleAddSubmit}
          noValidate
          aria-label="Add bookmark by link"
          className="neu-inset-panel mb-6 rounded-[20px] p-4"
        >
          <label
            htmlFor="bookmark-link-input"
            className="mb-2 block text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]"
          >
            Paste website or app link to save instantly with its original logo
          </label>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative min-w-0 flex-1">
              <Link2
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#0c3b61] dark:text-[#9bc4e2]"
                aria-hidden="true"
              />
              <input
                id="bookmark-link-input"
                type="text"
                value={linkInput}
                onChange={(e) => {
                  setLinkInput(e.target.value);
                  if (linkError) setLinkError(null);
                }}
                placeholder="e.g. github.com or https://example.com"
                className="input-recessed h-11 w-full rounded-xl pr-3 pl-10 font-mono text-sm font-medium focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="btn-3d btn-3d-primary inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-5 text-xs font-bold"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>
          {linkError && (
            <p
              role="alert"
              className="mt-2 text-xs font-bold text-[#991b1b] dark:text-amber-300"
            >
              {linkError}
            </p>
          )}
        </form>

        {filtered.length === 0 ? (
          <div className="py-8 text-center">
            <Bookmark className="mx-auto h-7 w-7 text-[#082947] dark:text-[#55b9f3]" aria-hidden="true" />
            <p className="mt-3 text-sm font-bold text-[#06223b] dark:text-[#eaf6ff]">
              {bookmarks.length === 0
                ? 'No personal bookmarks saved yet.'
                : 'No bookmarks match your search.'}
            </p>
            <p className="mt-1 text-xs font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
              Paste any link above and click Add — it appears right here with its original logo.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#06223b]/15 border-t border-b border-[#06223b]/15 dark:divide-[#eaf6ff]/12 dark:border-[#eaf6ff]/12">
            {filtered.map((item) => {
              const openDirectly =
                !inAndroidApp && directOpenMode && isLikelyFrameBlocked(item.url);
              const rowContent = (
                <>
                  <SiteLogo url={item.url} label={item.title} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold text-[#06223b] hover:underline dark:text-[#eaf6ff]">
                      {item.title}
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 truncate text-xs text-[#0c3b61] dark:text-[#9bc4e2]">
                      <span className="truncate font-mono">{extractHostname(item.url)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="shrink-0 tabular-nums">{formatTimestamp(item.savedAt)}</span>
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
                    {rowContent}
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenUrl(item.url, item.title)}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-3.5 text-left"
                  >
                    {rowContent}
                  </button>
                )}
                <div className="flex shrink-0 items-center gap-2">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    aria-label={`Open ${item.title} directly`}
                    className="btn-3d btn-3d-surface flex h-9 w-9 items-center justify-center rounded-xl"
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={() => onRemoveBookmark(item.id)}
                    aria-label={`Delete bookmark ${item.title}`}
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

      <CodeTesterModal
        open={codeTesterOpen}
        onClose={() => setCodeTesterOpen(false)}
        onToast={onToast}
      />

      <EarningCheckerModal
        open={Boolean(earningModalPlatform)}
        platform={earningModalPlatform || 'youtube'}
        onClose={() => setEarningModalPlatform(null)}
      />

      <SocialChannelCheckerModal
        open={Boolean(activeSocialCheckerPlatform)}
        platform={activeSocialCheckerPlatform || 'youtube'}
        onClose={() => setActiveSocialCheckerPlatform(null)}
      />
    </div>
  );
}
