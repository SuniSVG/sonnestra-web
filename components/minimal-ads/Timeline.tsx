'use client';

import React from 'react';
import { timelineTotal, type MinimalTimelineItem } from '@/lib/minimal-ads/contract';
import type { Locale } from '@/lib/i18n/config';
import { pick } from '@/lib/i18n/pick';

const COLORS = ['#FF9F1C', '#34D399', '#60A5FA', '#F472B6', '#FBBF24', '#A78BFA'];

/** Thanh thời gian của video: mỗi cảnh là một đoạn có độ dài tỉ lệ với thời lượng thật. */
export default function Timeline({ timeline, locale }: { timeline: MinimalTimelineItem[]; locale: Locale }) {
  const total = timelineTotal(timeline) || 1;
  if (timeline.length === 0) return null;

  return (
    <div className="space-y-2">
      <div className="overflow-x-auto">
        <div className="min-w-[320px]">
          <div className="flex h-12 rounded-xl overflow-hidden border border-[#26324D]">
            {timeline.map((t, i) => (
              <div
                key={t.index}
                title={`${t.line} (${t.duration.toFixed(1)}s)`}
                style={{ width: `${(t.duration / total) * 100}%`, background: COLORS[i % COLORS.length] }}
                className="flex items-center justify-center px-1 text-[12px] font-extrabold text-[#0B1220] border-r border-[#0B1220]/30 last:border-r-0"
              >
                {t.index}
              </div>
            ))}
          </div>
          <div className="relative h-4 mt-1 text-[10px] text-[#64748B]">
            {timeline.map((t) => (
              <span key={t.index} className="absolute -translate-x-0" style={{ left: `${(t.start / total) * 100}%` }}>
                {t.start.toFixed(1)}s
              </span>
            ))}
            <span className="absolute right-0">{total.toFixed(1)}s</span>
          </div>
        </div>
      </div>
      <ol className="space-y-1 text-sm">
        {timeline.map((t, i) => (
          <li key={t.index} className="flex items-start gap-2">
            <span className="mt-1 w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
            <span className="text-[#94A3B8] shrink-0 w-28">
              Shot {t.index} · {t.duration.toFixed(1)}s{t.kind === 'chart' ? ` · ${pick(locale, { en: 'chart', vi: 'biểu đồ' })}` : ''}
            </span>
            <span className="text-[#CBD5E1] break-words">{t.line}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
