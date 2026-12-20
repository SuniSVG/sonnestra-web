'use client';

import React from 'react';
import Link from '@/components/i18n/LocalizedLink';
import { Download } from 'lucide-react';
import type { MinimalAspect } from '@/lib/minimal-ads/contract';
import type { Locale } from '@/lib/i18n/config';
import { pick } from '@/lib/i18n/pick';

/** Khung video đúng tỉ lệ của job, không ép về 9:16. */
const FRAME: Record<MinimalAspect, string> = {
  '9:16': 'aspect-[9/16]',
  '16:9': 'aspect-video',
  '1:1': 'aspect-square',
};

interface Props {
  jobId: string;
  index: number;
  duration: number;
  line: string;
  aspectRatio: MinimalAspect;
  chart?: boolean;
  /** Các nhãn phụ như giọng, mẫu. */
  meta?: string[];
  /** Link tới trang chi tiết của video. */
  detailHref?: string;
  locale: Locale;
}

/** Một shot: video xem và tải riêng, kèm câu đọc và thông tin dựng. */
export default function ShotCard({ jobId, index, duration, line, aspectRatio, chart, meta = [], detailHref, locale }: Props) {
  const src = `/api/minimal-ads/shots/${jobId}/${index}`;
  const info = [`Shot ${index}`, `${duration.toFixed(1)}s`, aspectRatio, ...meta, ...(chart ? [pick(locale, { en: 'chart', vi: 'biểu đồ' })] : [])];
  return (
    <div className="space-y-2 min-w-0">
      <video src={src} controls playsInline preload="metadata" className={`w-full ${FRAME[aspectRatio]} object-cover rounded-xl bg-black`} />
      <p className="text-xs text-[#CBD5E1] line-clamp-2 min-h-[2rem]">{line}</p>
      <p className="text-[11px] text-[#64748B] truncate">{info.join(' · ')}</p>
      <div className="flex items-center justify-between text-[11px] font-semibold">
        <a href={src} download={`sonnestra_shot_${jobId}_${index}.mp4`} className="inline-flex items-center gap-1 text-[#34D399] hover:text-[#6EE7B7]">
          <Download className="w-3 h-3" /> {pick(locale, { en: 'Download', vi: 'Tải' })}
        </a>
        {detailHref && <Link href={detailHref} className="text-[#94A3B8] hover:text-[#F8FAFC]">{pick(locale, { en: 'Details', vi: 'Chi tiết' })}</Link>}
      </div>
    </div>
  );
}
