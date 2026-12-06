'use client';

import React, { useMemo } from 'react';
import Link from '@/components/i18n/LocalizedLink';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { Download } from 'lucide-react';
import type { VideoJob } from '@/lib/types';
import { parseMinimalResult } from '@/lib/minimal-ads/contract';
import Timeline from './Timeline';

/**
 * Thư viện shot: mọi video Minimal Ads đã xong, mỗi video là một nhóm gồm timeline
 * và các cảnh (shot) xem và tải riêng được. Dữ liệu lấy từ job, không gọi thêm máy chủ.
 */
export default function ShotLibrary({ jobs }: { jobs: VideoJob[] }) {
  const en = useLocale() === 'en';
  const v = (vi: string, e: string) => (en ? e : vi);

  const groups = useMemo(() => {
    return jobs
      .filter((j) => j.kind === 'minimal_ads' && j.status === 'done')
      .map((j) => ({ job: j, result: parseMinimalResult(j.result_text) }))
      .filter((g) => g.result && g.result.shots.length > 0);
  }, [jobs]);

  if (groups.length === 0) {
    return (
      <p className="text-sm text-[#64748B]">
        {v('Chưa có shot nào. Khi một video hoàn thành, các cảnh sẽ hiện ở đây.', 'No shots yet. When a video finishes, its scenes appear here.')}
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {groups.map(({ job, result }) => {
        const shots = [...(result?.shots ?? [])].sort((a, b) => a.index - b.index);
        return (
          <article key={job.id} className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-5 space-y-4">
            <header className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#F8FAFC] truncate max-w-[60ch]">{job.prompt}</p>
                <p className="text-xs text-[#64748B]">
                  {new Date(job.created_at).toLocaleString(en ? 'en-US' : 'vi-VN')} · {shots.length} {v('cảnh', 'shots')}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0 text-xs font-semibold">
                {job.output_key && (
                  <a href={`/api/videos/${job.id}`} download={`sonnestra_minimal_ads_${job.id}.mp4`} className="inline-flex items-center gap-1.5 text-[#34D399] hover:text-[#6EE7B7]">
                    <Download className="w-3.5 h-3.5" /> {v('Video ghép', 'Combined video')}
                  </a>
                )}
                <Link href={`/jobs/${job.id}`} className="text-[#94A3B8] hover:text-[#F8FAFC]">{v('Chi tiết', 'Details')}</Link>
              </div>
            </header>

            {result && <Timeline timeline={result.timeline} en={en} />}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {shots.map((shot) => {
                const src = `/api/minimal-ads/shots/${job.id}/${shot.index}`;
                const line = result?.timeline.find((t) => t.index === shot.index)?.line ?? '';
                return (
                  <div key={shot.index} className="space-y-2">
                    <video src={src} controls playsInline preload="metadata" className="w-full aspect-[9/16] object-cover rounded-xl bg-black" />
                    <p className="text-xs text-[#CBD5E1] line-clamp-2">{line}</p>
                    <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                      <span>{v('Shot', 'Shot')} {shot.index} · {shot.duration.toFixed(1)}s{result?.timeline.find((t) => t.index === shot.index)?.kind === 'chart' ? ` · ${v('biểu đồ', 'chart')}` : ''}</span>
                      <a href={src} download={`sonnestra_shot_${job.id}_${shot.index}.mp4`} className="text-[#34D399] hover:text-[#6EE7B7] font-semibold">{v('Tải', 'Download')}</a>
                    </div>
                  </div>
                );
              })}
            </div>
          </article>
        );
      })}
    </div>
  );
}
