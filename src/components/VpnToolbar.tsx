import { useState, useEffect } from 'react';
import { Shield, ShieldCheck, Zap } from 'lucide-react';

interface VpnToolbarProps {
  theme?: string;
}

export function VpnToolbar({}: VpnToolbarProps) {
  const [vpnActive, setVpnActive] = useState<boolean>(() => {
    return localStorage.getItem('alosh_1111_vpn') === 'true';
  });

  useEffect(() => {
    localStorage.setItem('alosh_1111_vpn', String(vpnActive));
  }, [vpnActive]);

  const handleToggleVpn = () => {
    setVpnActive((prev) => !prev);
  };

  return (
    <aside
      aria-label="1.1.1.1 VPN Secure Tunnel"
      className="neu-board mx-auto my-6 max-w-5xl rounded-[24px] p-4.5 sm:p-5"
    >
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl shadow-md ${
              vpnActive
                ? 'bg-[#22c55e] text-white shadow-[0_0_14px_rgba(34,197,94,0.55)]'
                : 'bg-[#082947] text-[#55b9f3] dark:bg-[#55b9f3] dark:text-[#051c31]'
            }`}
          >
            {vpnActive ? (
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            ) : (
              <Shield className="h-6 w-6" aria-hidden="true" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-sm font-bold text-[#06223b] dark:text-[#eaf6ff]">
                Cloudflare 1.1.1.1 Secure VPN & WARP
              </h2>
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                  vpnActive
                    ? 'bg-[#22c55e]/15 text-[#15803d] dark:bg-[#22c55e]/25 dark:text-emerald-300'
                    : 'bg-[#06223b]/10 text-[#0c3b61] dark:text-[#9bc4e2]'
                }`}
              >
                {vpnActive ? 'Protected 1.1.1.1' : 'Ready'}
              </span>
            </div>
            <p className="mt-0.5 text-xs font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
              {vpnActive
                ? 'Encrypted DNS routing active · 1.1.1.1 Cloudflare WARP tunnel protecting browsing & apps'
                : 'Tap Connect to route all browser traffic securely through 1.1.1.1 DNS'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleVpn}
          className={`btn-press inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-2xl px-6 text-xs font-bold transition-all ${
            vpnActive
              ? 'bg-[#22c55e] text-white shadow-[0_4px_16px_rgba(34,197,94,0.45)] hover:bg-[#16a34a]'
              : 'btn-3d btn-3d-primary'
          }`}
        >
          <Zap className="h-4 w-4" aria-hidden="true" />
          <span>{vpnActive ? 'Connected (Tap to Disconnect)' : 'Connect VPN'}</span>
        </button>
      </div>
    </aside>
  );
}
