import React from 'react';
import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { getLocale } from '@/lib/i18n/server';
import { pick } from '@/lib/i18n/pick';
import type { Locale } from '@/lib/i18n/config';
import { HONGGUO_SECTIONS, HONGGUO_SECTION_LIMIT, HONGGUO_SITE, type HongguoSection } from '@/config/hongguo';
import { listCategory, listHome, listRank, type HongguoItem } from '@/lib/hongguo/catalog';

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
    if (section.kind === 'home') return await listHome(HONGGUO_SECTION_LIMIT);
    if (!section.slug) return [];
    if (section.kind === 'category') return await listCategory(section.slug, HONGGUO_SECTION_LIMIT);
    return await listRank(section.slug, HONGGUO_SECTION_LIMIT);
  } catch (err: unknown) {
    console.error('[hongguo] không tải được mục:', err instanceof Error ? err.message : err);
    return null;
  }
}

function ItemCard({ item, locale }: { item: HongguoItem; locale: Locale }) {
  const t = (vi: string, en: string, zh: string) => pick<string>(locale, { vi, en, zh });
  return (
    <li className="flex flex-col bg-[#121B2E] border border-[#26324D] rounded-2xl p-4 gap-2">
      <h3 className="text-base font-bold text-[#F8FAFC] leading-snug">{item.title || `#${item.id}`}</h3>
      <div className="flex flex-wrap gap-2 text-xs text-[#94A3B8]">
        {item.episodeCount > 0 && (
          <span>{t(`${item.episodeCount} tập`, `${item.episodeCount} episodes`, `${item.episodeCount} 集`)}</span>
        )}
        {item.score && <span>★ {item.score}</span>}
        {item.tags.map((tag) => (
          <span key={tag} className="px-2 py-0.5 rounded-full border border-[#26324D]">{tag}</span>
        ))}
      </div>
      {item.desc && <p className="text-xs text-[#94A3B8] line-clamp-3">{item.desc}</p>}
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-auto inline-block text-center text-sm font-semibold rounded-xl px-3 py-2 bg-[#FF9F1C]/10 text-[#FF9F1C] border border-[#FF9F1C]/30 hover:bg-[#FF9F1C]/20 transition-colors"
      >
        {t('Xem trên Hồng Quả', 'Watch on Hongguo', '在红果观看')}
      </a>
    </li>
  );
}

export default async function HongguoPage() {
  const locale = await getLocale();
  const t = (vi: string, en: string, zh: string) => pick<string>(locale, { vi, en, zh });
  const sections = await Promise.all(HONGGUO_SECTIONS.map(async (s) => ({ section: s, items: await loadSection(s) })));

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 w-full">
        <header className="max-w-3xl space-y-3">
          <span className="inline-block text-xs uppercase tracking-widest text-[#FF9F1C] font-bold bg-[#FF9F1C]/10 px-3 py-1 rounded-full border border-[#FF9F1C]/20">
            {t('Công khai', 'Public', '公开')}
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold">
            {t('Phim ngắn Hồng Quả', 'Hongguo short dramas', '红果短剧')}
          </h1>
          <p className="text-sm leading-relaxed text-[#94A3B8]">
            {t(
              'Danh sách phim theo mục, kèm số tập và đường dẫn tới trang chính thức của Hồng Quả. Trang này không chứa video; bấm vào phim để xem trên Hồng Quả.',
              'Titles grouped by section, with episode counts and links to the official Hongguo site. This page hosts no video; open a title to watch it on Hongguo.',
              '按分类列出剧目，附集数及红果官方页面链接。本页不包含视频，请点击剧目在红果观看。',
            )}
          </p>
          <p className="text-xs text-[#94A3B8]">
            {t(
              'Hồng Quả là sản phẩm của bên thứ ba. Trang này không thuộc về, không được Hồng Quả bảo trợ hay liên kết.',
              'Hongguo is a third-party product. This page is not owned, sponsored or affiliated with Hongguo.',
              '红果为第三方产品。本页与红果无隶属、赞助或关联关系。',
            )}
          </p>
        </header>

        {sections.map(({ section, items }, idx) => (
          <section key={`${section.kind}-${section.slug ?? idx}`} className="mt-12 space-y-4" aria-labelledby={`hg-${idx}`}>
            <div className="flex items-baseline justify-between gap-4">
              <h2 id={`hg-${idx}`} className="text-xl font-bold">
                {pick<string>(locale, section.title)}
              </h2>
              <a href={HONGGUO_SITE} target="_blank" rel="noopener noreferrer" className="text-xs text-[#94A3B8] hover:text-[#FF9F1C]">
                {t('Mở hongguoduanju.com', 'Open hongguoduanju.com', '打开 hongguoduanju.com')}
              </a>
            </div>
            {items === null ? (
              <p className="text-sm text-[#94A3B8]">
                {t('Chưa tải được mục này. Thử lại sau.', 'This section could not be loaded. Try again later.', '暂时无法加载，请稍后再试。')}
              </p>
            ) : items.length === 0 ? (
              <p className="text-sm text-[#94A3B8]">{t('Chưa có phim.', 'No titles yet.', '暂无剧目。')}</p>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((item) => (
                  <ItemCard key={item.id} item={item} locale={locale} />
                ))}
              </ul>
            )}
          </section>
        ))}
      </main>
      <Footer />
    </div>
  );
}
