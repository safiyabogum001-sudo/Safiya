import { useState, useEffect } from 'react';
import { Calculator, DollarSign, TrendingUp, X } from 'lucide-react';

interface EarningCheckerModalProps {
  open: boolean;
  platform: 'youtube' | 'facebook' | 'tiktok';
  onClose: () => void;
}

export function EarningCheckerModal({ open, platform, onClose }: EarningCheckerModalProps) {
  const [metricValue, setMetricValue] = useState<string>('100000');
  const [cpmRate, setCpmRate] = useState<string>('4.5');

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const numericViews = parseFloat(metricValue) || 0;
  const numericCpm = parseFloat(cpmRate) || 0;
  
  // Real estimation formula: (Views / 1,000) * CPM
  const estimatedEarnings = (numericViews / 1000) * numericCpm;
  const estimatedMonthly = estimatedEarnings * 30; // Assuming daily equivalent volume

  const getPlatformDetails = () => {
    switch (platform) {
      case 'youtube':
        return {
          title: 'YouTube Creator Earning Calculator',
          label: 'Total Monthly Video Views',
          defaultCpm: '4.50',
          desc: 'Estimates ad revenue based on viewer geography, niche, and average CPM ($2 - $12).',
        };
      case 'facebook':
        return {
          title: 'Facebook Page & Reels Earning Checker',
          label: 'Total Monthly Reach / Video Views',
          defaultCpm: '2.80',
          desc: 'Estimates In-Stream Ads and Reels Play Bonus earnings ($1 - $6 CPM).',
        };
      case 'tiktok':
        return {
          title: 'TikTok Creator Rewards & Views Estimator',
          label: 'Monthly Qualified Views (>1s)',
          defaultCpm: '0.85',
          desc: 'Estimates Creator Rewards Program payout based on RPM ($0.40 - $1.50 per 1k views).',
        };
    }
  };

  const details = getPlatformDetails();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="earning-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06223b]/65 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        className="neu-board flex w-full max-w-lg flex-col rounded-[28px] p-5 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#06223b]/15 pb-3.5 dark:border-[#eaf6ff]/12">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#22c55e] text-white shadow-md">
              <DollarSign className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="earning-modal-title"
                className="font-display text-base font-bold text-[#06223b] dark:text-[#eaf6ff]"
              >
                {details.title}
              </h2>
              <p className="text-[11px] font-semibold text-[#0c3b61] dark:text-[#9bc4e2]">
                Real-time estimation tool for creators
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="btn-3d btn-3d-surface flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label
              htmlFor="metric-input"
              className="mb-1.5 block text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]"
            >
              {details.label}
            </label>
            <input
              id="metric-input"
              type="number"
              value={metricValue}
              onChange={(e) => setMetricValue(e.target.value)}
              className="input-recessed h-11 w-full rounded-xl px-3.5 font-mono text-sm font-semibold focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="cpm-input"
              className="mb-1.5 block text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]"
            >
              Estimated CPM / RPM Rate ($ USD)
            </label>
            <input
              id="cpm-input"
              type="number"
              step="0.1"
              value={cpmRate}
              onChange={(e) => setCpmRate(e.target.value)}
              className="input-recessed h-11 w-full rounded-xl px-3.5 font-mono text-sm font-semibold focus:outline-none"
            />
            <p className="mt-1 text-[11px] font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
              {details.desc}
            </p>
          </div>

          <div className="neu-inset-panel mt-4 rounded-2xl p-4 text-center">
            <div className="text-xs font-bold uppercase tracking-wider text-[#0c3b61] dark:text-[#9bc4e2]">
              Estimated Earnings
            </div>
            <div className="font-display mt-1 text-3xl font-extrabold text-[#06223b] sm:text-4xl dark:text-[#22c55e]">
              ${estimatedEarnings.toFixed(2)}{' '}
              <span className="text-xs font-bold text-[#0c3b61] dark:text-[#9bc4e2]">USD / batch</span>
            </div>
            <div className="mt-2 text-xs font-semibold text-[#0c3b61] dark:text-[#9bc4e2]">
              Projected Scale Equivalent: ~${estimatedMonthly.toLocaleString(undefined, { maximumFractionDigits: 0 })} /mo
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="btn-3d btn-3d-primary mt-2 flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-xl text-xs font-bold"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
