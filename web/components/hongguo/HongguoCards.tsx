import React from 'react';
import Link from 'next/link';
import { pick } from '@/lib/i18n/pick';
import type { Locale } from '@/lib/i18n/config';
import type { HongguoItem } from '@/lib/hongguo/store';
import { formatDuration, formatApproxTotal } from '@/lib/hongguo/format';

/** Danh sách số tập (chỉ số, không có video). Mỗi số dẫn sang trang chính thức của phim. */
function EpisodeList({ item, locale }: { item: HongguoItem; locale: Locale }) {
  const t = (vi: string, en: string, zh: string) => pick<string>(locale, { vi, en, zh });
  const n = item.episodeCount;
  if (n <= 0) return null;
  return (
    <details className="group/eps rounded-xl border border-[#26324D] bg-[#111A2E] px-3 py-2">
      <summary className="cursor-pointer text-xs font-semibold text-[#CBD5E1] select-none list-none flex items-center justify-between">
        <span>{t(`Danh sách tập (${n})`, `Episodes (${n})`, `分集列表 (${n})`)}</span>
        <span aria-hidden className="text-[#94A3B8] group-open/eps:rotate-90 transition-transform">›</span>
      </summary>
      <div className="mt-2 grid grid-cols-5 sm:grid-cols-6 gap-1.5 max-h-56 overflow-y-auto pr-1">
        {Array.from({ length: n }, (_, i) => i + 1).map((ep) => (
          <a
            key={ep}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            title={t(`Tập ${ep}: mở trang chính thức`, `Episode ${ep}: open official page`, `第${ep}集：打开官方页面`)}
            className="text-center text-[11px] tabular-nums py-1.5 rounded-md bg-[#1E293B] text-[#CBD5E1] hover:bg-[#FF9F1C] hover:text-[#0B1220] transition-colors"
          >
            {ep}
          </a>
        ))}
      </div>
    </details>
  );
}

/** Một phim: ảnh bìa 3:4, badge số tập và thời lượng, tên và thông tin. Bấm vào để mở trang chi tiết. */
export function PosterCard({ item, locale, eager = false }: { item: HongguoItem; locale: Locale; eager?: boolean }) {
  const t = (vi: string, en: string, zh: string) => pick<string>(locale, { vi, en, zh });
  const meta = [
    item.episodeCount > 0 ? t(`${item.episodeCount} tập`, `${item.episodeCount} eps`, `${item.episodeCount} 集`) : '',
    item.epDurationSec > 0
      ? t(`${formatDuration(item.epDurationSec)}/tập`, `${formatDuration(item.epDurationSec)}/ep`, `每集${formatDuration(item.epDurationSec)}`)
      : '',
    item.epDurationSec > 0 && item.episodeCount > 0 ? formatApproxTotal(item.epDurationSec * item.episodeCount) : '',
  ].filter(Boolean).join(' · ');

  return (
    // Link chỉ bao poster và tiêu đề. Danh sách tập (các thẻ <a>) nằm ngoài link, vì <a> lồng trong <a>
    // là HTML không hợp lệ: trình duyệt tự sửa DOM và gây lỗi hydration (React #418).
    <div className="space-y-2 min-w-0">
      <Link href={`/hongguo/${item.id}`} className="group block space-y-2 min-w-0">
        <div className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-[#1E293B] border border-[#26324D]">
          {item.cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.cover}
              alt={item.title}
              loading={eager ? 'eager' : 'lazy'}
              fetchPriority={eager ? 'high' : 'auto'}
              decoding="async"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          )}
          {item.episodeCount > 0 && (
            <span className="absolute bottom-2 right-2 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-black/60 text-white">
              {t(`Toàn ${item.episodeCount} tập`, `${item.episodeCount} eps`, `全${item.episodeCount}集`)}
            </span>
          )}
          {item.epDurationSec > 0 && (
            <span className="absolute bottom-2 left-2 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-black/60 text-white tabular-nums">
              {formatDuration(item.epDurationSec)}
            </span>
          )}
        </div>
        <h3 className="text-sm font-semibold text-[#F8FAFC] line-clamp-2 group-hover:text-[#FF9F1C] transition-colors">
          {item.title || `#${item.id}`}
        </h3>
        {/* Tên gốc tiếng Trung hiện dưới tên đã dịch. Dữ liệu cache cũ có thể thiếu trường này. */}
        {item.titleOriginal && item.titleOriginal !== item.title && (
          <p lang="zh" className="-mt-1 text-[11px] text-[#94A3B8] line-clamp-1">{item.titleOriginal}</p>
        )}
        {meta && <p className="text-[11px] text-[#94A3B8] tabular-nums">{meta}</p>}
      </Link>
      <EpisodeList item={item} locale={locale} />
      {item.tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {item.tags.slice(0, 3).map((tag, i) => {
            const original = item.tagsOriginal?.[i];
            return (
              <span key={`${tag}-${i}`} className="text-[11px] px-1.5 py-0.5 rounded bg-[#1E293B] text-[#94A3B8]">
                {tag}
                {original && original !== tag && <span lang="zh" className="text-[#64748B]"> · {original}</span>}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Khung giữ chỗ cho một thẻ phim khi đang tải. */
export function PosterSkeleton() {
  return (
    <div className="space-y-2 animate-pulse" aria-hidden>
      <div className="aspect-[3/4] rounded-2xl bg-[#1E293B] border border-[#26324D]" />
      <div className="h-3.5 w-4/5 rounded bg-[#1E293B]" />
      <div className="h-3 w-1/2 rounded bg-[#1E293B]" />
    </div>
  );
}
