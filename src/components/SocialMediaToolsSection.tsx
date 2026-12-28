import { useState, useEffect } from 'react';
import {
  Award,
  BarChart3,
  CheckCircle2,
  DollarSign,
  Globe,
  Search,
  Users,
  Video,
  X,
} from 'lucide-react';
import { SocialChannelCheckerModal } from './SocialChannelCheckerModal';

interface SocialMediaToolsSectionProps {
  onOpenEarningModal: (platform: 'youtube' | 'facebook' | 'tiktok') => void;
}

export function SocialMediaToolsSection({ onOpenEarningModal }: SocialMediaToolsSectionProps) {
  const [activePlatform, setActivePlatform] = useState<'youtube' | 'facebook' | 'tiktok'>('youtube');
  const [modalOpen, setModalOpen] = useState(false);
  const [targetPlatformForModal, setTargetPlatformForModal] = useState<'youtube' | 'facebook' | 'tiktok'>('youtube');

  const handleOpenChecker = (p: 'youtube' | 'facebook' | 'tiktok') => {
    setTargetPlatformForModal(p);
    setModalOpen(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => handleOpenChecker('youtube')}
          className="btn-3d btn-3d-primary inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold"
        >
          <Youtube className="h-3.5 w-3.5 text-[#ffea00]" aria-hidden="true" />
          <span>YouTube Stats & Earnings</span>
        </button>
        <button
          type="button"
          onClick={() => handleOpenChecker('facebook')}
          className="btn-3d btn-3d-surface inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold text-blue-600 dark:text-blue-300"
        >
          <span>Facebook Page Stats</span>
        </button>
        <button
          type="button"
          onClick={() => handleOpenChecker('tiktok')}
          className="btn-3d btn-3d-surface inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold text-[#06223b] dark:text-[#55b9f3]"
        >
          <span>TikTok Creator Stats</span>
        </button>
      </div>

      <SocialChannelCheckerModal
        open={modalOpen}
        platform={targetPlatformForModal}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}

function Youtube(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}
