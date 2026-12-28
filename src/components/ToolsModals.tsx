import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { deriveTitleFromUrl, isExternalDeepLink } from '../utils/browser';
import { SiteLogo } from './SiteLogo';
import { isDangerousScheme } from '../utils/security';

interface AddShortcutModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (label: string, url: string) => void;
}

const DOMAIN_PATTERN = /^([\w-]+\.)+[a-z]{2,}(:\d+)?(\/.*)?$/i;

export function AddShortcutModal({ open, onClose, onSave }: AddShortcutModalProps) {
  const [label, setLabel] = useState('');
  const [url, setUrl] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLabel('');
    setUrl('');
    setUrlError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const trimmedUrl = url.trim();
  const previewUrl =
    trimmedUrl && !isDangerousScheme(trimmedUrl)
      ? /^https?:\/\//i.test(trimmedUrl)
        ? trimmedUrl
        : DOMAIN_PATTERN.test(trimmedUrl)
          ? `https://${trimmedUrl}`
          : ''
      : '';
  const previewLabel = label.trim() || (previewUrl ? deriveTitleFromUrl(previewUrl) : 'Site');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmedUrl) {
      setUrlError('Paste a website link or domain.');
      return;
    }
    if (isDangerousScheme(trimmedUrl)) {
      setUrlError('Unsafe link blocked for your protection.');
      return;
    }

    let normalizedUrl = '';
    if (isExternalDeepLink(trimmedUrl)) {
      normalizedUrl = trimmedUrl;
    } else if (/^https?:\/\//i.test(trimmedUrl)) {
      try {
        const parsed = new URL(trimmedUrl);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          setUrlError('Only http and https links are allowed.');
          return;
        }
        normalizedUrl = parsed.toString();
      } catch {
        setUrlError('Enter a valid website link.');
        return;
      }
    } else if (DOMAIN_PATTERN.test(trimmedUrl)) {
      normalizedUrl = `https://${trimmedUrl}`;
    } else {
      setUrlError('Enter a valid link like bbc.com or https://example.com.');
      return;
    }

    const finalLabel = (label.trim() || deriveTitleFromUrl(normalizedUrl)).slice(0, 28);
    onSave(finalLabel, normalizedUrl);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add custom shortcut"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06223b]/45 p-4 backdrop-blur-sm"
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="neu-board w-full max-w-sm rounded-[26px] p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-[#06223b] dark:text-[#eaf6ff]">
            Add Shortcut
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Add Shortcut dialog"
            className="btn-3d btn-3d-surface flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {previewUrl && (
            <div className="flex items-center gap-3 rounded-2xl bg-[#06223b]/6 p-3 dark:bg-white/6">
              <SiteLogo url={previewUrl} label={previewLabel} size="md" />
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-[#06223b] dark:text-[#eaf6ff]">
                  {previewLabel}
                </div>
                <div className="truncate font-mono text-xs text-[#0c3b61] dark:text-[#9bc4e2]">
                  {previewUrl}
                </div>
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="shortcut-url"
              className="block text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]"
            >
              Website link or domain
            </label>
            <input
              id="shortcut-url"
              type="text"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (urlError) setUrlError(null);
              }}
              placeholder="e.g. instagram.com or https://bbc.com"
              className="input-recessed mt-1.5 min-h-[42px] w-full rounded-xl px-3.5 font-mono text-sm font-medium focus:outline-none"
            />
            {urlError && (
              <p className="mt-1 text-xs font-bold text-[#991b1b] dark:text-amber-300">
                {urlError}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="shortcut-name"
              className="block text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]"
            >
              Name <span className="font-normal opacity-75">(optional — auto-filled)</span>
            </label>
            <input
              id="shortcut-name"
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              maxLength={28}
              placeholder="Auto-detected from link"
              className="input-recessed mt-1.5 min-h-[42px] w-full rounded-xl px-3.5 text-sm font-semibold focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="btn-3d btn-3d-surface min-h-[42px] cursor-pointer rounded-xl px-4 text-xs font-bold"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn-3d btn-3d-primary min-h-[42px] cursor-pointer rounded-xl px-5 text-xs font-bold"
          >
            Add Shortcut
          </button>
        </div>
      </form>
    </div>
  );
}
