import { useEffect, useState } from 'react';
import { getSiteLogoUrl } from '../utils/logo';

interface SiteLogoProps {
  url: string;
  label: string;
  fallbackGlyph?: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  sm: { box: 'h-9 w-9 rounded-xl', img: 'h-5 w-5 rounded-md', text: 'text-xs' },
  md: { box: 'h-11 w-11 rounded-2xl', img: 'h-7 w-7 rounded-lg', text: 'text-base' },
  lg: { box: 'h-16 w-16 rounded-[20px]', img: 'h-10 w-10 rounded-xl', text: 'text-2xl' },
} as const;

export function SiteLogo({ url, label, fallbackGlyph, size = 'md' }: SiteLogoProps) {
  const logoUrl = getSiteLogoUrl(url, size === 'lg' ? 128 : 128);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [logoUrl]);

  const cls = SIZE_CLASSES[size];
  const glyph = (fallbackGlyph || label.trim().charAt(0) || '?').toUpperCase().slice(0, 2);

  if (!logoUrl || failed) {
    return (
      <span
        aria-hidden="true"
        className={`font-display glyph-3d flex shrink-0 items-center justify-center font-bold ${cls.box} ${cls.text}`}
      >
        {glyph}
      </span>
    );
  }

  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden bg-white shadow-[3px_3px_8px_rgba(6,34,59,0.2),-2px_-2px_6px_rgba(255,255,255,0.65)] ring-1 ring-[#06223b]/10 dark:bg-[#eaf6ff] dark:shadow-[3px_3px_8px_rgba(0,0,0,0.45)] dark:ring-white/15 ${cls.box}`}
    >
      <img
        src={logoUrl}
        alt=""
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`object-contain ${cls.img}`}
      />
    </span>
  );
}
