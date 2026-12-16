import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { getLocale } from '@/lib/i18n/server';
import { pick } from '@/lib/i18n/pick';
import type { Locale } from '@/lib/i18n/config';
import { HONGGUO_SECTIONS, HONGGUO_MAX_PAGES, HONGGUO_SITE, type HongguoSection } from '@/config/hongguo';
import { listAll, type HongguoItem } from '@/lib/hongguo/catalog';
import { localizeItemsToVi } from '@/lib/hongguo/translate';
import { formatDuration, formatApproxTotal } from '@/lib/hongguo/format';

/** Làm mới danh sách mỗi giờ. */
export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return {
    title: pick<string>(locale, {
      vi: 'Phim ngắn Hồng Quả - Danh sách phim',
      en: 'Hongguo short dramas - Title list',
      zh: '红果短剧 - 剧目列表',
    }),
    description: pick<string>(locale, {
      vi: 'Danh sách phim ngắn Hồng Quả theo mục, kèm số tập và đường dẫn tới trang chính thức.',
      en: 'Hongguo short dramas grouped by section, with episode counts and links to the official site.',
      zh: '按分类列出红果短剧，附集数与官方页面链接。',
    }),
  };
}

async function loadSection(section: HongguoSection): Promise<HongguoItem[] | null> {
  try {
    return await listAll(section.kind, section.slug, HONGGUO_MAX_PAGES);
  } catch (err: unknown) {
    console.error('[hongguo] không tải được mục', section.slug, ':', err instanceof Error ? err.message : err);
    return null;
  }
}

/** Danh sách số tập (chỉ số, không có video). Mỗi số dẫn sang trang chính thức của phim, nơi chọn tập để xem. */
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
      <p className="mt-2 text-[10px] text-[#94A3B8]">
        {t('Bấm số tập sẽ mở trang chính thức của phim.', 'Tapping an episode opens the official title page.', '点击集数将打开官方剧目页面。')}
      </p>
    </details>
  );
}

/** Một phim: ảnh bìa 3:4, badge số tập ở góc dưới, tên và thẻ bên dưới. Bấm sang trang chính thức. */
function PosterCard({ item, locale }: { item: HongguoItem; locale: Locale }) {
  const t = (vi: string, en: string, zh: string) => pick<string>(locale, { vi, en, zh });
  return (
    <Link href={`/hongguo/${item.id}`} className="group block space-y-2 min-w-0">
      <div className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-[#1E293B] border border-[#26324D]">
        {item.cover && (
          // Ảnh bìa lấy trực tiếp từ CDN của Hồng Quả; trang chỉ hiển thị, không lưu trữ.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.cover}
            alt={item.title}
            loading="lazy"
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
      <p className="text-[11px] text-[#94A3B8] tabular-nums">
        {[
          item.episodeCount > 0 ? t(`${item.episodeCount} tập`, `${item.episodeCount} eps`, `${item.episodeCount} 集`) : '',
          item.epDurationSec > 0
            ? t(
                `${formatDuration(item.epDurationSec)}/tập`,
                `${formatDuration(item.epDurationSec)}/ep`,
                `每集${formatDuration(item.epDurationSec)}`,
              )
            : '',
          item.epDurationSec > 0 && item.episodeCount > 0
            ? formatApproxTotal(item.epDurationSec * item.episodeCount)
            : '',
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>
      <EpisodeList item={item} locale={locale} />
      {item.tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {item.tags.slice(0, 3).map((tag, i) => (
            <span key={`${tag}-${i}`} className="text-[11px] px-1.5 py-0.5 rounded bg-[#1E293B] text-[#94A3B8]">
              {tag}
            </span>
          ))}
        </div>
      )}
    </Link>
  );
}

export default async function HongguoPage() {
  const locale = await getLocale();
  const t = (vi: string, en: string, zh: string) => pick<string>(locale, { vi, en, zh });
  const sections = await Promise.all(
    HONGGUO_SECTIONS.map(async (s) => {
      const items = await loadSection(s);
      // Chỉ dịch khi xem bản tiếng Việt; bản tiếng Anh và tiếng Trung giữ nguyên chữ gốc.
      const localized = items && locale === 'vi' ? await localizeItemsToVi(items) : items;
      return { section: s, items: localized };
    }),
  );

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14 space-y-14">
        <header className="max-w-3xl space-y-3">
          <span className="inline-block text-xs uppercase tracking-widest text-[#FF9F1C] font-bold bg-[#FF9F1C]/10 px-3 py-1 rounded-full border border-[#FF9F1C]/20">
            {t('Công khai', 'Public', '公开')}
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold">{t('Phim ngắn Hồng Quả', 'Hongguo short dramas', '红果短剧')}</h1>
          <p className="text-sm leading-relaxed text-[#94A3B8]">
            {t(
              'Danh sách phim theo mục. Trang này không chứa video; bấm vào phim để xem trên trang chính thức của Hồng Quả.',
              'Titles grouped by section. This page hosts no video; open a title to watch it on the official Hongguo site.',
              '按分类列出剧目。本页不包含视频，点击剧目即可在红果官方页面观看。',
            )}
          </p>
          <p className="text-xs text-[#94A3B8]">
            {t(
              'Hồng Quả là sản phẩm của bên thứ ba. Trang này không thuộc về, không được Hồng Quả bảo trợ hay liên kết. Ảnh bìa thuộc quyền của chủ sở hữu tương ứng. Tên và thẻ phim được dịch tự động từ tiếng Trung nên có thể chưa chính xác.',
              'Hongguo is a third-party product. This page is not owned, sponsored or affiliated with Hongguo. Cover art belongs to its respective owners. Titles and tags are machine-translated from Chinese and may be inaccurate.',
              '红果为第三方产品。本页与红果无隶属、赞助或关联关系。封面图片归其各自权利人所有。',
            )}
          </p>
        </header>

        <nav aria-label={t('Mục', 'Sections', '分类')} className="sticky top-0 z-10 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-3 bg-[#0B1220]/90 backdrop-blur border-b border-[#26324D] overflow-x-auto">
          <ul className="flex gap-2 whitespace-nowrap">
            {sections.map(({ section, items }, idx) => (
              <li key={`nav-${section.kind}-${section.slug}`}>
                <a
                  href={`#hg-sec-${idx}`}
                  className="inline-block text-xs sm:text-sm px-3 py-1.5 rounded-full border border-[#26324D] text-[#CBD5E1] hover:text-[#FF9F1C] hover:border-[#FF9F1C]/40 transition-colors"
                >
                  {pick<string>(locale, section.title)}
                  {items && items.length > 0 && <span className="ml-1.5 text-[#94A3B8]">{items.length}</span>}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {sections.map(({ section, items }, idx) => (
          <section
            key={`${section.kind}-${section.slug}`}
            id={`hg-sec-${idx}`}
            aria-labelledby={`hg-${idx}`}
            className="space-y-5 scroll-mt-24"
          >
            <a
              href={`${HONGGUO_SITE}/${section.kind}/${section.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 group"
            >
              <h2 id={`hg-${idx}`} className="text-xl sm:text-2xl font-bold group-hover:text-[#FF9F1C] transition-colors">
                {pick<string>(locale, section.title)}
              </h2>
              <span aria-hidden className="text-xl text-[#94A3B8] group-hover:text-[#FF9F1C]">›</span>
            </a>

            {items === null ? (
              <p className="text-sm text-[#94A3B8]">
                {t('Chưa tải được mục này. Thử lại sau.', 'This section could not be loaded. Try again later.', '暂时无法加载，请稍后再试。')}
              </p>
            ) : items.length === 0 ? (
              <p className="text-sm text-[#94A3B8]">{t('Chưa có phim.', 'No titles yet.', '暂无剧目。')}</p>
            ) : (
              <>
                <p className="text-xs text-[#94A3B8]">{t(`${items.length} phim`, `${items.length} titles`, `${items.length} 部`)}</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-4 gap-y-6">
                  {items.map((item) => (
                    <PosterCard key={item.id} item={item} locale={locale} />
                  ))}
                </div>
              </>
            )}
          </section>
        ))}
      </main>
      <Footer />
    </div>
  );
}
