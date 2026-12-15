'use client';

import React, { useMemo, useState } from 'react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import type { VideoJob } from '@/lib/types';
import { MINIMAL_ASPECTS, MINIMAL_TEMPLATES, type MinimalAspect, type MinimalTemplate } from '@/lib/minimal-ads/contract';
import { buildShotLibrary, filterShotLibrary, type LibraryFilter } from '@/lib/minimal-ads/library';
import ShotCard from './ShotCard';
import { pick } from '@/lib/i18n/pick';

const field =
  'w-full bg-[#0B1220] border border-[#26324D] rounded-xl px-3 py-2 text-sm text-[#F8FAFC] placeholder:text-[#475569] focus:outline-none focus:border-[#FF9F1C]';

/** Thư viện tổng: mọi shot của mọi video Minimal Ads đã xong, lọc được theo giọng, mẫu và tỉ lệ. */
export default function ShotLibrary({ jobs }: { jobs: VideoJob[] }) {
  const locale = useLocale();
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));
  const [filter, setFilter] = useState<LibraryFilter>({ query: '', voice: '', template: '', aspectRatio: '' });

  const all = useMemo(() => buildShotLibrary(jobs), [jobs]);
  const voices = useMemo(() => Array.from(new Set(all.map((s) => s.voice))).sort((a, b) => a.localeCompare(b, 'vi')), [all]);
  const shown = useMemo(() => filterShotLibrary(all, filter), [all, filter]);
  const videoCount = new Set(shown.map((s) => s.jobId)).size;

  const templateName: Record<MinimalTemplate, string> = { minimal: v('Tối giản', 'Minimal'), split: v('Tách đôi', 'Split'), phone: v('Điện thoại', 'Phone') };

  if (all.length === 0) {
    return (
      <p className="text-sm text-[#64748B]">
        {v('Chưa có shot nào. Khi một video hoàn thành, các cảnh sẽ hiện ở đây.', 'No shots yet. When a video finishes, its scenes appear here.')}
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <input
          value={filter.query ?? ''}
          onChange={(e) => setFilter((f) => ({ ...f, query: e.target.value }))}
          placeholder={v('Tìm theo câu hoặc prompt', 'Search by line or prompt')}
          className={`${field} sm:col-span-1`}
          aria-label={v('Tìm shot', 'Search shots')}
        />
        <select value={filter.voice ?? ''} onChange={(e) => setFilter((f) => ({ ...f, voice: e.target.value }))} className={field} aria-label={v('Lọc theo giọng', 'Filter by voice')}>
          <option value="">{v('Tất cả giọng', 'All voices')}</option>
          {voices.map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
        <select value={filter.template ?? ''} onChange={(e) => setFilter((f) => ({ ...f, template: e.target.value as MinimalTemplate | '' }))} className={field} aria-label={v('Lọc theo mẫu', 'Filter by template')}>
          <option value="">{v('Tất cả mẫu', 'All templates')}</option>
          {MINIMAL_TEMPLATES.map((t) => <option key={t} value={t}>{templateName[t]}</option>)}
        </select>
        <select value={filter.aspectRatio ?? ''} onChange={(e) => setFilter((f) => ({ ...f, aspectRatio: e.target.value as MinimalAspect | '' }))} className={field} aria-label={v('Lọc theo tỉ lệ', 'Filter by aspect ratio')}>
          <option value="">{v('Mọi tỉ lệ', 'All ratios')}</option>
          {MINIMAL_ASPECTS.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
      </div>

      <p className="text-xs text-[#64748B]">
        {v(`${shown.length} shot từ ${videoCount} video`, `${shown.length} shots from ${videoCount} videos`)}
      </p>

      {shown.length === 0 ? (
        <p className="text-sm text-[#64748B]">{v('Không có shot khớp bộ lọc.', 'No shots match these filters.')}</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {shown.map((s) => (
            <ShotCard
              key={s.key}
              jobId={s.jobId}
              index={s.index}
              duration={s.duration}
              line={s.line}
              aspectRatio={s.aspectRatio}
              chart={s.kind === 'chart'}
              meta={[s.voice, templateName[s.template], new Date(s.createdAt).toLocaleDateString(pick(locale, { en: 'en-US', vi: 'vi-VN' }))]}
              detailHref={`/jobs/${s.jobId}`}
              locale={locale}
            />
          ))}
        </div>
      )}
    </div>
  );
}
