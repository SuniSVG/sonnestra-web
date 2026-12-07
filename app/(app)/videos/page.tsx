'use client';

import React, { useEffect, useState } from 'react';
import Link from '@/components/i18n/LocalizedLink';
import { Play, Heart, MessageCircle, Loader2, Film, AlertCircle } from 'lucide-react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { formatDuration, readApiError, type PublicVideo } from '@/lib/public-videos/contract';

/** Tab Video công khai: ai cũng xem được danh sách, không cần đăng nhập. */
export default function PublicVideosPage() {
  const en = useLocale() === 'en';
  const v = (vi: string, e: string) => (en ? e : vi);

  const [videos, setVideos] = useState<PublicVideo[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch('/api/public-videos', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) throw new Error(await readApiError(res, v('Không tải được danh sách', 'Could not load the list')));
        return (await res.json()) as { videos: PublicVideo[] };
      })
      .then((data) => {
        if (alive) setVideos(data.videos);
      })
      .catch((err: unknown) => {
        if (alive) setError(err instanceof Error ? err.message : v('Lỗi không xác định', 'Unknown error'));
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [en]);

  const dateFmt = new Intl.DateTimeFormat(en ? 'en-US' : 'vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });

  return (
    <div className="min-h-screen bg-[#0A0F1A] text-[#F8FAFC]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <header className="mb-8">
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight">{v('Video công khai', 'Public videos')}</h1>
          <p className="mt-2 text-[15px] text-[#94A3B8]">
            {v(
              'Xem không cần đăng nhập. Muốn thích hoặc bình luận, hãy đăng nhập.',
              'Watch without signing in. Sign in to like or comment.'
            )}
          </p>
        </header>

        {videos === null && !error && (
          <div className="flex items-center gap-2 text-[#94A3B8] py-20 justify-center">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>{v('Đang tải...', 'Loading...')}</span>
          </div>
        )}

        {error && (
          <div role="alert" className="flex items-start gap-3 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-4 text-sm text-[#FCA5A5]">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {videos && videos.length === 0 && (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[#26324D] py-20 text-center text-[#94A3B8]">
            <Film className="w-10 h-10 text-[#475569]" />
            <p>{v('Chưa có video nào được đăng.', 'No videos have been published yet.')}</p>
          </div>
        )}

        {videos && videos.length > 0 && (
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {videos.map((video) => {
              const duration = formatDuration(video.durationSeconds);
              return (
                <li key={video.id}>
                  <Link
                    href={`/videos/${video.id}`}
                    className="group block overflow-hidden rounded-2xl border border-[#26324D] bg-[#121B2E] hover:border-[#34D399]/40 transition-colors"
                  >
                    <div className="relative aspect-video bg-[#0B1220] flex items-center justify-center">
                      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 group-hover:bg-[#34D399]/20 transition-colors">
                        <Play className="w-5 h-5 text-[#F8FAFC] ml-0.5" />
                      </span>
                      {duration && (
                        <span className="absolute bottom-2 right-2 rounded-md bg-black/70 px-1.5 py-0.5 text-xs font-medium">{duration}</span>
                      )}
                    </div>
                    <div className="p-4">
                      <h2 className="font-semibold leading-snug line-clamp-2">{video.title}</h2>
                      <div className="mt-3 flex items-center justify-between text-xs text-[#94A3B8]">
                        <span>{dateFmt.format(new Date(video.createdAt))}</span>
                        <span className="flex items-center gap-3">
                          <span className="flex items-center gap-1" aria-label={v('Lượt thích', 'Likes')}>
                            <Heart className={`w-3.5 h-3.5 ${video.liked ? 'fill-[#F43F5E] text-[#F43F5E]' : ''}`} />
                            {video.likeCount}
                          </span>
                          <span className="flex items-center gap-1" aria-label={v('Bình luận', 'Comments')}>
                            <MessageCircle className="w-3.5 h-3.5" />
                            {video.commentCount}
                          </span>
                        </span>
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
