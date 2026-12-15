'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from '@/components/i18n/LocalizedLink';
import { Play, Heart, MessageCircle, Eye, Loader2, Film, AlertCircle, Search, X, Sparkles, Clock, TrendingUp } from 'lucide-react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import {
  formatCount,
  formatDuration,
  readApiError,
  videoPath,
  type PublicVideo,
  type SortKey,
} from '@/lib/public-videos/contract';
import { pick } from '@/lib/i18n/pick';
import type { Locale } from '@/lib/i18n/config';

/** Số giây phát thử khi rê chuột vào thẻ, giống cách xem trước của các nền tảng video ngắn. */
const PREVIEW_SECONDS = 8;
const SEARCH_DEBOUNCE_MS = 300;

export interface ListResponse {
  videos: PublicVideo[];
  nextOffset: number | null;
  signedIn: boolean;
  personalized: boolean;
}

/**
 * Tab Video công khai: xem không cần đăng nhập. Đăng nhập thì có mục "Dành cho bạn" theo sở thích.
 * initial: trang đầu (thịnh hành) do server dựng sẵn, để HTML gửi về đã có danh sách video và link
 * tới từng trang video, Google đọc được mà không cần chạy JavaScript. Sau đó trình duyệt vẫn tải lại
 * để cá nhân hóa cho người đã đăng nhập.
 */
export default function PublicVideosBrowser({ initial }: { initial?: ListResponse | null }) {
  const locale = useLocale();
  const en = locale !== 'vi';
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));

  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('for-you');
  const [videos, setVideos] = useState<PublicVideo[]>(initial?.videos ?? []);
  const [nextOffset, setNextOffset] = useState<number | null>(initial?.nextOffset ?? null);
  const [meta, setMeta] = useState<{ signedIn: boolean; personalized: boolean } | null>(null);
  const [loading, setLoading] = useState(!initial);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Gõ xong mới tìm, tránh gọi API ở mỗi ký tự
  useEffect(() => {
    const t = window.setTimeout(() => setQuery(input.trim()), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(t);
  }, [input]);

  const fetchPage = useCallback(
    async (offset: number, signal: AbortSignal): Promise<ListResponse> => {
      const params = new URLSearchParams({ sort, offset: String(offset) });
      if (query) params.set('q', query);
      const res = await fetch(`/api/public-videos?${params.toString()}`, { cache: 'no-store', signal });
      if (!res.ok) throw new Error(await readApiError(res, v('Không tải được danh sách', 'Could not load the list')));
      return (await res.json()) as ListResponse;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sort, query, en]
  );

  // Đổi tab hoặc từ khóa thì tải lại từ đầu. Yêu cầu cũ bị hủy để không ghi đè kết quả mới.
  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    setError(null);
    fetchPage(0, ctrl.signal)
      .then((data) => {
        setVideos(data.videos);
        setNextOffset(data.nextOffset);
        setMeta({ signedIn: data.signedIn, personalized: data.personalized });
      })
      .catch((err: unknown) => {
        if (ctrl.signal.aborted) return;
        setError(err instanceof Error ? err.message : v('Lỗi không xác định', 'Unknown error'));
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchPage]);

  async function loadMore() {
    if (nextOffset === null || loadingMore) return;
    setLoadingMore(true);
    try {
      const data = await fetchPage(nextOffset, new AbortController().signal);
      setVideos((cur) => {
        const seen = new Set(cur.map((x) => x.id));
        return [...cur, ...data.videos.filter((x) => !seen.has(x.id))];
      });
      setNextOffset(data.nextOffset);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : v('Lỗi không xác định', 'Unknown error'));
    } finally {
      setLoadingMore(false);
    }
  }

  const signedIn = meta?.signedIn ?? false;
  // Trình xem vuốt theo đúng sắp xếp và từ khóa đang chọn
  // Đường dẫn chuẩn có tên video (tốt cho SEO). ?sort=&q= chỉ để trình xem mở đúng danh sách;
  // trang video khai báo canonical không có tham số nên Google không coi là trang trùng.
  const viewHref = (video: PublicVideo) => `${videoPath(video)}?sort=${sort}${query ? `&q=${encodeURIComponent(query)}` : ''}`;
  const tabs: Array<{ key: SortKey; label: string; icon: React.ReactNode }> = [
    {
      key: 'for-you',
      label: signedIn ? v('Dành cho bạn', 'For you') : v('Thịnh hành', 'Trending'),
      icon: signedIn ? <Sparkles className="w-3.5 h-3.5" /> : <TrendingUp className="w-3.5 h-3.5" />,
    },
    { key: 'new', label: v('Mới nhất', 'Newest'), icon: <Clock className="w-3.5 h-3.5" /> },
    { key: 'views', label: v('Xem nhiều', 'Most viewed'), icon: <Eye className="w-3.5 h-3.5" /> },
    { key: 'likes', label: v('Yêu thích', 'Most liked'), icon: <Heart className="w-3.5 h-3.5" /> },
  ];

  const emptyText = query
    ? v(`Không có video nào khớp với "${query}".`, `No videos match "${query}".`)
    : v('Chưa có video nào được đăng.', 'No videos have been published yet.');

  return (
    <div className="min-h-screen bg-[#0A0F1A] text-[#F8FAFC]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <header className="mb-6">
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight">{v('Video công khai', 'Public videos')}</h1>
          <p className="mt-2 text-[15px] text-[#94A3B8]">
            {v(
              'Xem không cần đăng nhập. Muốn thích hoặc bình luận, hãy đăng nhập.',
              'Watch without signing in. Sign in to like or comment.'
            )}
          </p>
        </header>

        <div className="mb-4 relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64748B]" />
          <input
            type="search"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={v('Tìm theo tiêu đề hoặc nội dung...', 'Search by title or description...')}
            aria-label={v('Tìm video', 'Search videos')}
            maxLength={100}
            className="w-full rounded-xl border border-[#26324D] bg-[#121B2E] py-2.5 pl-10 pr-10 text-sm placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#34D399]/40"
          />
          {input && (
            <button
              type="button"
              onClick={() => setInput('')}
              aria-label={v('Xóa tìm kiếm', 'Clear search')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#94A3B8] hover:text-[#F8FAFC]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="mb-6 flex flex-wrap items-center gap-2" role="tablist" aria-label={v('Cách sắp xếp', 'Sort order')}>
          {tabs.map((t) => {
            const active = sort === t.key;
            return (
              <button
                key={t.key}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setSort(t.key)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
                  active
                    ? 'border-[#34D399]/50 bg-[#34D399]/15 text-[#A7F3D0]'
                    : 'border-[#26324D] text-[#CBD5E1] hover:bg-white/[0.05]'
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            );
          })}
        </div>

        {meta && !meta.signedIn && (
          <p className="mb-6 text-sm text-[#94A3B8]">
            <Link href="/auth/login?next=/videos" className="text-[#34D399] hover:underline">
              {v('Đăng nhập', 'Sign in')}
            </Link>
            {v(
              ' để xem đề xuất theo sở thích của bạn, dựa trên video bạn đã xem và từ khóa bạn đã tìm.',
              ' to get suggestions based on the videos you watch and the searches you make.'
            )}
          </p>
        )}

        {loading && videos.length === 0 && (
          <div className="flex items-center gap-2 text-[#94A3B8] py-20 justify-center">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>{v('Đang tải...', 'Loading...')}</span>
          </div>
        )}

        {error && (
          <div role="alert" className="mb-6 flex items-start gap-3 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-4 text-sm text-[#FCA5A5]">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!loading && !error && videos.length === 0 && (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[#26324D] py-20 text-center text-[#94A3B8]">
            <Film className="w-10 h-10 text-[#475569]" />
            <p>{emptyText}</p>
          </div>
        )}

        {videos.length > 0 && (
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {videos.map((video) => (
              <VideoCard key={video.id} video={video} locale={locale} href={viewHref(video)} />
            ))}
          </ul>
        )}

        {nextOffset !== null && (
          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={loadMore}
              disabled={loadingMore}
              className="inline-flex items-center gap-2 rounded-full border border-[#26324D] px-5 py-2.5 text-sm font-medium text-[#CBD5E1] hover:bg-white/[0.05] disabled:opacity-60"
            >
              {loadingMore && <Loader2 className="w-4 h-4 animate-spin" />}
              {v('Xem thêm', 'Load more')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/** Chỉ render thẻ có video khi thẻ gần màn hình, để một trang nhiều video không tải hết cùng lúc. */
function useNearViewport<T extends Element>() {
  const ref = useRef<T | null>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near || typeof IntersectionObserver === 'undefined') {
      if (!near && typeof IntersectionObserver === 'undefined') setNear(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: '300px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [near]);
  return { ref, near };
}

function VideoCard({ video, locale, href }: { video: PublicVideo; locale: Locale; href: string }) {
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));
  const { ref: wrapRef, near } = useNearViewport<HTMLLIElement>();
  const vidRef = useRef<HTMLVideoElement>(null);
  const duration = formatDuration(video.durationSeconds);
  // Cố định múi giờ để ngày dựng ở server (UTC) khớp với ngày hiển thị ở trình duyệt
  const dateFmt = new Intl.DateTimeFormat(pick(locale, { en: 'en-US', vi: 'vi-VN' }), { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' });

  // Xem trước: phát im lặng từ đầu, dừng sau PREVIEW_SECONDS hoặc khi rời chuột
  function startPreview() {
    const el = vidRef.current;
    if (!el) return;
    el.currentTime = 0;
    el.play().catch(() => {});
  }
  function stopPreview() {
    const el = vidRef.current;
    if (!el) return;
    el.pause();
    el.currentTime = 0;
  }
  function onTimeUpdate() {
    const el = vidRef.current;
    if (el && el.currentTime >= PREVIEW_SECONDS) stopPreview();
  }

  return (
    <li ref={wrapRef}>
      <Link
        href={href}
        onMouseEnter={startPreview}
        onMouseLeave={stopPreview}
        onFocus={startPreview}
        onBlur={stopPreview}
        className="group block overflow-hidden surface card-interactive"
      >
        <div className="relative aspect-video bg-[#0B1220] overflow-hidden">
          {video.thumbnailUrl && (
            // Ảnh bìa có sẵn trong HTML: hiện ngay, có alt cho Google Hình ảnh
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={video.thumbnailUrl}
              alt={video.title}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          {near && video.url && (
            // eslint-disable-next-line jsx-a11y/media-has-caption
            <video
              ref={vidRef}
              src={`${video.url}#t=0.1`}
              muted
              playsInline
              preload={video.thumbnailUrl ? 'none' : 'metadata'}
              poster={video.thumbnailUrl ?? undefined}
              onTimeUpdate={onTimeUpdate}
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          <span className="absolute inset-0 flex items-center justify-center transition-opacity group-hover:opacity-0">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-black/50">
              <Play className="w-5 h-5 text-[#F8FAFC] ml-0.5" />
            </span>
          </span>
          {duration && (
            <span className="absolute bottom-2 right-2 rounded-md bg-black/75 px-1.5 py-0.5 text-xs font-medium text-white">
              {duration}
            </span>
          )}
        </div>
        <div className="p-4">
          <h2 className="font-semibold leading-snug line-clamp-2 text-[#F8FAFC]">{video.title || v('Chưa có tiêu đề', 'Untitled')}</h2>
          <div className="mt-3 flex items-center justify-between gap-2 text-xs text-[#94A3B8]">
            <span>{dateFmt.format(new Date(video.createdAt))}</span>
            <span className="flex items-center gap-3">
              <span className="flex items-center gap-1 font-medium text-[#CBD5E1]" aria-label={v('Lượt xem', 'Views')} title={v('Lượt xem', 'Views')}>
                <Eye className="w-3.5 h-3.5" />
                {formatCount(video.viewCount, locale)}
              </span>
              <span className={`flex items-center gap-1 ${video.liked ? 'text-[#FDA4AF]' : ''}`} aria-label={v('Lượt thích', 'Likes')} title={v('Lượt thích', 'Likes')}>
                <Heart className={`w-3.5 h-3.5 ${video.liked ? 'fill-[#F43F5E] text-[#F43F5E]' : ''}`} />
                {formatCount(video.likeCount, locale)}
              </span>
              <span className="flex items-center gap-1" aria-label={v('Bình luận', 'Comments')} title={v('Bình luận', 'Comments')}>
                <MessageCircle className="w-3.5 h-3.5" />
                {formatCount(video.commentCount, locale)}
              </span>
            </span>
          </div>
        </div>
      </Link>
    </li>
  );
}
