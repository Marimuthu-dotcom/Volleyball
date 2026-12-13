import { useEffect, useState } from 'react';

export function StatCard({ label, value, numericValue, suffix = '', helper, icon: Icon, tone = 'neutral' }) {
  const [displayNum, setDisplayNum] = useState(numericValue ?? 0);

  useEffect(() => {
    if (typeof numericValue !== 'number' || Number.isNaN(numericValue)) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplayNum(numericValue);
      return;
    }

    const start = 0;
    const duration = 350;
    const startTime = performance.now();
    let frameId;

    const tick = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayNum(Math.round(start + (numericValue - start) * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [numericValue]);

  const toneStyles = {
    orange: 'bg-[#FFF7ED] text-[#F97316] border-[#FED7AA]',
    green: 'bg-[#F0FDF4] text-[#16A34A] border-[#BBF7D0]',
    red: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]',
    neutral: 'bg-[#F8FAFC] text-[#64748B] border-[#E2E8F0]',
  };

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] animate-fade-in">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#64748B] truncate">{label}</p>
          <p className="mt-2 text-2xl font-bold text-[#1F2937] tabular-nums">
            {value !== undefined ? value : `${displayNum}${suffix}`}
          </p>
        </div>
        {Icon && (
          <div
            className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
              toneStyles[tone] || toneStyles.neutral
            }`}
          >
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
      {helper && <p className="mt-2 text-xs text-[#64748B] truncate">{helper}</p>}
    </div>
  );
}
