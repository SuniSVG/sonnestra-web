'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { pick } from '@/lib/i18n/pick';
import type { Locale } from '@/lib/i18n/config';
import type { HongguoItem } from '@/lib/hongguo/store';
import { PAGE_STEP } from '@/lib/hongguo/format';
import { PosterCard, PosterSkeleton } from './HongguoCards';

type Status = 'idle' | 'loading' | 'done' | 'error';

/** Chờ sau lần gõ cuối rồi mới tìm, để không gửi yêu cầu cho mỗi ký tự. */
const DEBOUNCE_MS = 300;

type Props = {
  locale: Locale;
  /** Nội dung trang thường (thanh mục và các mục phim). Ẩn khi đang tìm, không unmount. */
  children: React.ReactNode;
};

/**
 * Ô tìm kiếm phim theo tên. Khi có từ khóa, kết quả lấy từ /api/hongguo?q= trên toàn bộ danh sách
 * thay cho các mục. Xóa từ khóa thì hiện lại các mục như cũ. Từ khóa nằm trên URL (?q=) nên tải lại
 * trang hoặc bấm quay lại vẫn giữ kết quả.
 */
export default function HongguoSearch({ locale, children }: Props) {
  const t = (vi: string, en: string, zh: string) => pick<string>(locale, { vi, en, zh });

  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<HongguoItem[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState<Status>('idle');

  // Mỗi lần bắt đầu truy vấn mới thì tăng seq. Phản hồi của truy vấn cũ có seq khác nên bị bỏ.
  const seqRef = useRef(0);
  // Số dòng server đã trả về tính tới nay cho truy vấn hiện tại, dùng làm offset cho lần tải tiếp.
  const loadedRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const fetchPage = useCallback(
    async (q: string, offset: number, replace: boolean) => {
      const seq = replace ? ++seqRef.current : seqRef.current;
      if (replace) {
        setResults([]);
        setTotal(0);
        loadedRef.current = 0;
      }
      setStatus('loading');
      try {
        const url = `/api/hongguo?q=${encodeURIComponent(q)}&locale=${locale}&offset=${offset}&limit=${PAGE_STEP}`;
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as { items: HongguoItem[]; total: number };
        if (seq !== seqRef.current) return;

        loadedRef.current = offset + data.items.length;
        // Server trả về rỗng dù tổng còn lớn hơn: dừng ở đây để không gọi lặp.
        setTotal(data.items.length === 0 ? loadedRef.current : data.total);
        setResults((prev) => {
          const base = replace ? [] : prev;
          const seen = new Set(base.map((i) => i.id));
          return [...base, ...data.items.filter((i) => !seen.has(i.id))];
        });
        setStatus('done');
      } catch {
        if (seq === seqRef.current) setStatus('error');
      }
    },
    [locale],
  );

  // Đặt từ khóa đang tìm và ghi lên URL (replaceState, không thêm vào lịch sử).
  const commit = useCallback((q: string) => {
    setQuery(q);
    const url = new URL(window.location.href);
    if (q) url.searchParams.set('q', q);
    else url.searchParams.delete('q');
    window.history.replaceState(window.history.state, '', url.toString());
  }, []);

  // Khi người dùng mở đường dẫn có ?q=, điền sẵn và tìm luôn.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('q')?.trim() ?? '';
    if (q) {
      setInput(q);
      commit(q);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [commit]);

  // Có từ khóa thì tải trang đầu. Không có thì đưa về trạng thái ban đầu và hủy truy vấn đang chạy.
  useEffect(() => {
    if (!query) {
      seqRef.current++;
      loadedRef.current = 0;
      setResults([]);
      setTotal(0);
      setStatus('idle');
      return;
    }
    void fetchPage(query, 0, true);
  }, [query, fetchPage]);

  // Cuộn gần cuối kết quả thì tải thêm, giống các mục phim.
  useEffect(() => {
    const el = sentinelRef.current;
    if (!query || status !== 'done' || !el || loadedRef.current >= total) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) void fetchPage(query, loadedRef.current, false);
      },
      { rootMargin: '600px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [query, status, total, fetchPage]);

  const cancelTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const onChange = (value: string) => {
    setInput(value);
    cancelTimer();
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      commit(value.trim());
    }, DEBOUNCE_MS);
  };

  const clear = () => {
    cancelTimer();
    setInput('');
    commit('');
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    cancelTimer();
    commit(input.trim());
  };

  const retry = () => {
    if (results.length === 0) void fetchPage(query, 0, true);
    else void fetchPage(query, loadedRef.current, false);
  };

  const active = query.length > 0;

  let summary = '';
  if (active) {
    if (status === 'error') {
      summary = t('Không tải được kết quả.', 'Could not load results.', '无法加载结果。');
    } else if (status === 'loading' && total === 0) {
      summary = t('Đang tìm…', 'Searching…', '搜索中…');
    } else if (total === 0) {
      summary = t(`Không có phim nào khớp "${query}".`, `No titles match "${query}".`, `没有与"${query}"匹配的剧目。`);
    } else {
      summary = t(
        `Hiển thị ${results.length} / ${total} phim khớp "${query}"`,
        `Showing ${results.length} of ${total} titles matching "${query}"`,
        `显示 ${results.length} / ${total} 部与"${query}"匹配的剧目`,
      );
    }
  }

  return (
    <>
      <form role="search" onSubmit={onSubmit} className="relative">
        <label htmlFor="hg-search" className="sr-only">
          {t('Tìm phim theo tên', 'Search titles by name', '按剧名搜索')}
        </label>
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8]"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          id="hg-search"
          type="search"
          value={input}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') clear();
          }}
          placeholder={t('Tìm phim theo tên…', 'Search titles…', '搜索剧名…')}
          autoComplete="off"
          enterKeyHint="search"
          className="w-full rounded-full bg-[#111A2E] border border-[#26324D] pl-11 pr-12 py-3 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#FF9F1C] focus:ring-2 focus:ring-[#FF9F1C]/20 [&::-webkit-search-cancel-button]:appearance-none"
        />
        {input && (
          <button
            type="button"
            onClick={clear}
            aria-label={t('Xóa tìm kiếm', 'Clear search', '清除搜索')}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full text-lg leading-none text-[#94A3B8] hover:text-[#FF9F1C] hover:bg-[#1E293B] transition-colors"
          >
            <span aria-hidden>×</span>
          </button>
        )}
      </form>

      <div hidden={active}>{children}</div>

      {active && (
        <section aria-label={t('Kết quả tìm kiếm', 'Search results', '搜索结果')} className="space-y-5 scroll-mt-6">
          <p className="text-xs text-[#94A3B8]" aria-live="polite">
            {summary}
          </p>

          {status === 'error' && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={retry}
                className="px-5 py-2.5 rounded-full border border-[#26324D] text-sm text-[#CBD5E1] hover:text-[#FF9F1C] transition-colors"
              >
                {t('Thử lại', 'Try again', '重试')}
              </button>
            </div>
          )}

          {(results.length > 0 || status === 'loading') && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-4 gap-y-6">
              {results.map((item) => (
                <PosterCard key={item.id} item={item} locale={locale} />
              ))}
              {status === 'loading' && Array.from({ length: 6 }, (_, i) => <PosterSkeleton key={`sk-${i}`} />)}
            </div>
          )}

          <div ref={sentinelRef} aria-hidden className="h-px" />
        </section>
      )}
    </>
  );
}
