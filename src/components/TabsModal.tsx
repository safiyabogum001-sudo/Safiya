import { useEffect } from 'react';
import { Home, Lock, Plus, Search, Trash2, X } from 'lucide-react';
import { getTabDisplayInfo, type BrowserTab } from '../utils/tabs';
import { SiteLogo } from './SiteLogo';

interface TabsModalProps {
  open: boolean;
  tabs: BrowserTab[];
  activeTabId: string;
  onClose: () => void;
  onSelectTab: (tabId: string) => void;
  onNewTab: () => void;
  onCloseTab: (tabId: string) => void;
  onCloseAllTabs: () => void;
}

export function TabsModal({
  open,
  tabs,
  activeTabId,
  onClose,
  onSelectTab,
  onNewTab,
  onCloseTab,
  onCloseAllTabs,
}: TabsModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tabs-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#06223b]/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="neu-board flex max-h-[84dvh] w-full max-w-2xl flex-col rounded-t-[28px] p-4 sm:rounded-[28px] sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#06223b]/15 pb-3.5 dark:border-[#eaf6ff]/12">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 min-w-[32px] items-center justify-center rounded-lg border-2 border-[#06223b] px-1.5 text-sm font-extrabold text-[#06223b] dark:border-[#55b9f3] dark:text-[#eaf6ff]">
              {tabs.length}
            </span>
            <div>
              <h2
                id="tabs-modal-title"
                className="font-display text-lg font-bold leading-tight text-[#06223b] dark:text-[#eaf6ff]"
              >
                Open Tabs
              </h2>
              <p className="text-[11px] font-semibold text-[#0c3b61] dark:text-[#9bc4e2]">
                {tabs.length === 1
                  ? '1 window active'
                  : `${tabs.length} windows active`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onNewTab}
              className="btn-3d btn-3d-primary inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-xs font-bold"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New Tab</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close tabs switcher"
              className="btn-3d btn-3d-surface flex h-[38px] w-[38px] shrink-0 cursor-pointer items-center justify-center rounded-xl"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 overflow-y-auto py-1 pr-0.5 sm:grid-cols-3 sm:gap-3.5">
          {tabs.map((tab, idx) => {
            const info = getTabDisplayInfo(tab);
            const isActive = tab.id === activeTabId;

            return (
              <div
                key={tab.id}
                className={`group relative flex flex-col overflow-hidden rounded-2xl border-2 transition-all ${
                  isActive
                    ? 'border-[#082947] bg-[#64c3f7] shadow-[0_8px_18px_rgba(6,34,59,0.22)] dark:border-[#55b9f3] dark:bg-[#14304a]'
                    : 'card-3d border-transparent'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5 border-b border-[#06223b]/10 px-2.5 py-1.5 dark:border-[#eaf6ff]/10">
                  <span className="truncate text-[10px] font-bold text-[#0c3b61] dark:text-[#9bc4e2]">
                    {isActive ? 'Active' : `Tab ${idx + 1}`}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseTab(tab.id);
                    }}
                    aria-label={`Close ${info.title} tab`}
                    className="btn-press flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#06223b] hover:bg-[#06223b]/12 dark:text-[#eaf6ff] dark:hover:bg-[#eaf6ff]/12"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className="btn-press flex min-h-[104px] w-full flex-1 cursor-pointer flex-col items-center justify-center px-3 py-4 text-center"
                >
                  {info.isPrivate ? (
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#082947] text-[#ffea00] shadow-md dark:bg-[#55b9f3] dark:text-[#051c31]">
                      <Lock className="h-5 w-5" aria-hidden="true" />
                    </div>
                  ) : info.isSearch ? (
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#082947] text-[#f2faff] shadow-md dark:bg-[#55b9f3] dark:text-[#051c31]">
                      <Search className="h-5 w-5" aria-hidden="true" />
                    </div>
                  ) : info.logoUrl ? (
                    <SiteLogo url={info.logoUrl} label={info.title} size="md" />
                  ) : (
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#082947] text-[#f2faff] shadow-md dark:bg-[#55b9f3] dark:text-[#051c31]">
                      <Home className="h-5 w-5" aria-hidden="true" />
                    </div>
                  )}

                  <div className="mt-2.5 w-full">
                    <div className="truncate text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]">
                      {info.title}
                    </div>
                    <div className="mt-0.5 truncate text-[10px] font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
                      {info.subtitle}
                    </div>
                  </div>
                </button>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#06223b]/15 pt-3.5 dark:border-[#eaf6ff]/12">
          {tabs.length > 1 ? (
            <button
              type="button"
              onClick={onCloseAllTabs}
              className="btn-3d btn-3d-danger-soft inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-xs font-bold"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Close All</span>
            </button>
          ) : (
            <span className="text-[11px] font-semibold text-[#0c3b61] dark:text-[#9bc4e2]">
              Tap New Tab to browse multiple sites
            </span>
          )}

          <button
            type="button"
            onClick={onClose}
            className="btn-3d btn-3d-surface inline-flex min-h-[38px] cursor-pointer items-center whitespace-nowrap rounded-xl px-4 text-xs font-bold"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
