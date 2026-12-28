import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, ExternalLink, QrCode, Smartphone, X } from 'lucide-react';
import { SiteLogo } from './SiteLogo';
import { buildDestinationUrl, extractHostname } from '../utils/browser';

interface QrPreset {
  id: string;
  label: string;
  url: string;
}

const DEFAULT_PRESETS: QrPreset[] = [
  { id: 'whatsapp', label: 'WhatsApp Web', url: 'https://web.whatsapp.com' },
  { id: 'facebook', label: 'Facebook', url: 'https://m.facebook.com' },
  { id: 'messenger', label: 'Messenger', url: 'https://www.messenger.com' },
  { id: 'youtube', label: 'YouTube', url: 'https://m.youtube.com' },
  { id: 'google', label: 'Google', url: 'https://www.google.com' },
];

interface QrConnectModalProps {
  open: boolean;
  onClose: () => void;
  onOpenAndroidKit?: () => void;
  onToast: (msg: string) => void;
  appUrl?: string;
}

export function QrConnectModal({
  open,
  onClose,
  onOpenAndroidKit,
  onToast,
  appUrl,
}: QrConnectModalProps) {
  const presets: QrPreset[] = appUrl
    ? [
        ...DEFAULT_PRESETS,
        { id: 'aloshweb', label: 'Alosh Web', url: appUrl },
      ]
    : DEFAULT_PRESETS;

  const [selectedUrl, setSelectedUrl] = useState(DEFAULT_PRESETS[0].url);
  const [selectedLabel, setSelectedLabel] = useState(DEFAULT_PRESETS[0].label);
  const [customInput, setCustomInput] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !selectedUrl) return;
    let active = true;
    QRCode.toDataURL(selectedUrl, {
      width: 240,
      margin: 2,
      color: {
        dark: '#06223b',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'M',
    })
      .then((dataUrl) => {
        if (active) setQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (active) setQrDataUrl(null);
      });
    return () => {
      active = false;
    };
  }, [open, selectedUrl]);

  if (!open) return null;

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customInput.trim();
    if (!cleaned) return;
    const dest = buildDestinationUrl(cleaned);
    if (!dest.startsWith('http://') && !dest.startsWith('https://')) {
      onToast('Enter a valid website link.');
      return;
    }
    setSelectedUrl(dest);
    setSelectedLabel(extractHostname(dest));
    setCustomInput('');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(selectedUrl);
      setCopied(true);
      onToast('Link copied.');
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      onToast('Could not copy link.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#051c31]/60 p-3 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        className="neu-board relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-[28px] p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="glyph-3d flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
              <QrCode className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="qr-modal-title"
                className="font-display text-lg font-bold text-[#06223b] dark:text-[#eaf6ff]"
              >
                Quick QR Open
              </h2>
              <p className="text-[11px] font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
                Scan on your phone or open directly
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR modal"
            className="btn-3d btn-3d-surface flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {presets.map((preset) => {
            const active = selectedUrl === preset.url;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setSelectedUrl(preset.url);
                  setSelectedLabel(preset.label);
                }}
                className={`btn-3d inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-bold ${
                  active ? 'btn-3d-primary' : 'btn-3d-surface'
                }`}
              >
                <SiteLogo url={preset.url} label={preset.label} size="sm" />
                <span>{preset.label}</span>
              </button>
            );
          })}
        </div>

        <div className="neu-inset-panel mt-4 flex flex-col items-center rounded-[22px] p-5 text-center">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`QR code to open ${selectedLabel}`}
              width={200}
              height={200}
              className="h-[200px] w-[200px] rounded-2xl bg-white p-2 shadow-sm"
            />
          ) : (
            <div className="flex h-[200px] w-[200px] items-center justify-center rounded-2xl bg-white text-xs font-bold text-[#06223b]">
              Generating QR...
            </div>
          )}

          <div className="mt-3 text-sm font-bold text-[#06223b] dark:text-[#eaf6ff]">
            {selectedLabel}
          </div>
          <div className="mt-0.5 max-w-full truncate font-mono text-[11px] font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
            {selectedUrl}
          </div>

          <div className="mt-4 flex w-full flex-wrap items-center justify-center gap-2">
            <a
              href={selectedUrl}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="btn-3d btn-3d-primary inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-4 text-xs font-bold"
            >
              <span>Open {selectedLabel}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy link"
              className="btn-3d btn-3d-surface inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-bold"
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-700 dark:text-emerald-300" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleApplyCustom} className="mt-4 flex gap-2">
          <input
            type="text"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            placeholder="Custom link (e.g. instagram.com)"
            aria-label="Custom URL for QR code"
            className="input-recessed h-10 min-w-0 flex-1 rounded-xl px-3 text-xs font-semibold focus:outline-none"
          />
          <button
            type="submit"
            className="btn-3d btn-3d-surface h-10 shrink-0 cursor-pointer rounded-xl px-3.5 text-xs font-bold"
          >
            Make QR
          </button>
        </form>

        <p className="mt-4 text-[11px] leading-relaxed font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
          <strong className="text-[#06223b] dark:text-[#eaf6ff]">Note:</strong> This QR opens the official website link on your device (generated privately in your browser — never sent anywhere). WhatsApp&apos;s live account-login QR code is only created on{' '}
          <span className="font-mono font-semibold">web.whatsapp.com</span> itself, or inside the Alosh Web Android APK.
        </p>

        {onOpenAndroidKit && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAndroidKit();
            }}
            className="btn-3d btn-3d-surface mt-3 inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold"
          >
            <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Open Android APK Kit (for in-app WhatsApp &amp; Facebook)</span>
          </button>
        )}
      </div>
    </div>
  );
}
