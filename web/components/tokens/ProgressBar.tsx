import React from 'react';

export type BarTone = 'amber' | 'emerald' | 'blue';

const TONE: Record<BarTone, string> = {
  amber: 'bg-[#FFA51E]',
  emerald: 'bg-[#34D399]',
  blue: 'bg-[#60A5FA]',
};

/** Thanh tiến trình mảnh, tự giới hạn 0–100%. */
export function ProgressBar({
  value,
  max,
  tone = 'amber',
  label,
  className = '',
}: {
  value: number;
  max: number;
  tone?: BarTone;
  label?: string;
  className?: string;
}) {
  const pct = max > 0 ? Math.max(0, Math.min(100, Math.round((value / max) * 100))) : 0;
  return (
    <div className={className}>
      {label && (
        <div className="flex items-center justify-between text-[11px] text-[#94A3B8] mb-1">
          <span className="truncate">{label}</span>
          <span className="tabular-nums ml-2">{pct}%</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-1.5 w-full rounded-full bg-[#1A2540] overflow-hidden"
      >
        <div className={`h-full rounded-full ${TONE[tone]} transition-all duration-500`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
