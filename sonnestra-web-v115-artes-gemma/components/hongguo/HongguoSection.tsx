'use client';

import React, { useEffect, useRef, useState } from 'react';
import { pick } from '@/lib/i18n/pick';
import type { Locale } from '@/lib/i18n/config';
import type { HongguoItem } from '@/lib/hongguo/store';
import { PAGE_STEP } from '@/lib/hongguo/format';
import { PosterCard, PosterSkeleton } from './HongguoCards';

type Props = {
  id: string;
  slug: string;
  title: string;
  href: string;
  locale: Locale;
  initialItems: HongguoItem[];
  initialTotal: number;
  /** Số thẻ đầu tiên tải eager (phần trên màn hình). */
  eagerCount: number;
  /**
   * Server không đọc được dữ liệu: mục tự tải trang đầu ở trình duyệt. Trong lúc đó hiện skeleton,
   * lỗi thì đợi rồi thử lại, không hiện thông báo lỗi.
   */
  deferred?: boolean;
};

const RETRY_MIN_MS = 2000;
const RETRY_MAX_MS = 30000;

async function requestPage(slug: string, locale: Locale, offset: number): Promise<{ items: HongguoItem[]; total: number }> {
  const url = `/api/hongguo?section=${encodeURIComponent(slug)}&locale=${locale}&offset=${offset}&limit=${PAGE_STEP}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as { items: HongguoItem[]; total: number };
}

/**
 * Một mục phim. Trang đầu do server render sẵn. Khi cuộn gần cuối mục, tải thêm PAGE_STEP phim
 * từ /api/hongguo. Trong lúc tải hiện skeleton.
 */
export default function HongguoSection({
  id,
  slug,
  title,
  href,
  locale,
  initialItems,
  initialTotal,
  eagerCount,
  deferred = false,
}: Props) {
  const t = (vi: string, en: string, zh: string) => pick<string>(locale, { vi, en, zh });

  const [items, setItems] = useState<HongguoItem[]>(initialItems);
  const [fetched, setFetched] = useState(initialItems.length);
  const [total, setTotal] = useState(initialTotal);
  const [loading, setLoading] = useState(deferred);
  const [failed, setFailed] = useState(false);

  // Ref để đọc giá trị mới nhất trong callback của IntersectionObserver.
  const fetchedRef = useRef(initialItems.length);
  const totalRef = useRef(initialTotal);
  const loadingRef = useRef(deferred);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // Trang server không đọc được dữ liệu: tự tải trang đầu, lỗi thì thử lại với độ trễ tăng dần.
  useEffect(() => {
    if (!deferred) return;
    let cancelled = false;
    const run = async (attempt: number) => {
      try {
        const data = await requestPage(slug, locale, 0);
        if (cancelled) return;
        fetchedRef.current = data.items.length;
        totalRef.current = data.total;
        loadingRef.current = false;
        setItems(data.items);
        setFetched(data.items.length);
        setTotal(data.total);
        setLoading(false);
      } catch {
        if (cancelled) return;
        const delay = Math.min(RETRY_MIN_MS * 2 ** attempt, RETRY_MAX_MS);
        window.setTimeout(() => {
          if (!cancelled) void run(attempt + 1);
        }, delay);
      }
    };
    void run(0);
    return () => {
      cancelled = true;
    };
  }, [deferred, slug, locale]);

  const loadMore = async () => {
    if (loadingRef.current || fetchedRef.current >= totalRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    setFailed(false);
    try {
      const data = await requestPage(slug, locale, fetchedRef.current);

      if (data.items.length === 0) {
        // Không có gì thêm dù tổng số báo còn: dừng để tránh gọi lặp.
        totalRef.current = fetchedRef.current;
        setTotal(fetchedRef.current);
      } else {
        fetchedRef.current += data.items.length;
        totalRef.current = data.total;
        setFetched(fetchedRef.current);
        setTotal(data.total);
        setItems((prev) => {
          const seen = new Set(prev.map((i) => i.id));
          return [...prev, ...data.items.filter((i) => !seen.has(i.id))];
        });
      }
    } catch {
      setFailed(true);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  };

  const loadMoreRef = useRef(loadMore);
  loadMoreRef.current = loadMore;

  // Quan sát điểm cuối mục. Observer được tạo lại sau mỗi lần tải xong, nên nếu điểm cuối vẫn
  // nằm trong vùng gần màn hình thì lượt tiếp theo được kích hoạt ngay.
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || loading || failed || fetched >= total) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) void loadMoreRef.current();
      },
      { rootMargin: '600px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [loading, failed, fetched, total]);

  return (
    <section id={id} aria-labelledby={`${id}-title`} className="space-y-5 scroll-mt-6">
      <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 group">
        <h2 id={`${id}-title`} className="text-xl sm:text-2xl font-bold group-hover:text-[#FF9F1C] transition-colors">
          {title}
        </h2>
        <span aria-hidden className="text-xl text-[#94A3B8] group-hover:text-[#FF9F1C]">›</span>
      </a>

      {items.length === 0 && !loading ? (
        <p className="text-sm text-[#94A3B8]">{t('Chưa có phim.', 'No titles yet.', '暂无剧目。')}</p>
      ) : (
        <>
          {items.length > 0 && (
            <p className="text-xs text-[#94A3B8]" aria-live="polite">
              {t(`Hiển thị ${items.length} / ${total} phim`, `Showing ${items.length} of ${total} titles`, `显示 ${items.length} / ${total} 部`)}
            </p>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-4 gap-y-6">
            {items.map((item, i) => (
              <PosterCard key={item.id} item={item} locale={locale} eager={i < eagerCount} />
            ))}
            {loading &&
              Array.from({ length: 6 }, (_, i) => <PosterSkeleton key={`sk-${i}`} />)}
          </div>
        </>
      )}

      <div ref={sentinelRef} aria-hidden className="h-px" />

      {failed && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => void loadMore()}
            className="px-5 py-2.5 rounded-full border border-[#26324D] text-sm text-[#CBD5E1] hover:text-[#FF9F1C] transition-colors"
          >
            {t('Tải lại phần còn lại', 'Retry loading more', '重新加载')}
          </button>
        </div>
      )}
    </section>
  );
}
