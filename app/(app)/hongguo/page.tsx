import React from 'react';
import type { Metadata } from 'next';
import { getLocale } from '@/lib/i18n/server';
import { pick } from '@/lib/i18n/pick';
import type { Locale } from '@/lib/i18n/config';
import { HONGGUO_SECTIONS, HONGGUO_SITE } from '@/config/hongguo';
import { loadSectionPages, getSyncStatus } from '@/lib/hongguo/store';
import { PAGE_STEP } from '@/lib/hongguo/format';
import { primeCovers } from '@/lib/hongguo/preload';
import HongguoSection from '@/components/hongguo/HongguoSection';

// Không khai báo revalidate: trang gọi headers() qua getLocale() nên là trang động.
// Việc cache HTML được xử lý bằng Cache-Control trong next.config.ts (s-maxage) để CDN giữ bản render.

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return {
    robots: { index: true, follow: true },
    title: pick<string>(locale, {
      vi: 'Phim ngắn Hồng Quả - Danh sách phim',
      en: 'Hongguo short dramas - Title list',
      zh: '红果短剧 - 剧目列表',
    }),
    description: pick<string>(locale, {
      vi: 'Danh sách phim ngắn Hồng Quả theo mục, kèm số tập, thời lượng và đường dẫn tới trang chính thức.',
      en: 'Hongguo short dramas grouped by section, with episode counts and links to the official site.',
      zh: '按分类列出红果短剧，附集数与官方页面链接。',
    }),
  };
}

function formatTime(iso: string | null, locale: Locale): string {
  if (!iso) return '';
  const tag = locale === 'zh' ? 'zh-CN' : locale === 'en' ? 'en-US' : 'vi-VN';
  return new Date(iso).toLocaleString(tag, { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short' });
}

export default async function HongguoPage() {
  const locale = await getLocale();
  const t = (vi: string, en: string, zh: string) => pick<string>(locale, { vi, en, zh });

  let bySection: Awaited<ReturnType<typeof loadSectionPages>> | null = null;
  let status: { lastSuccessAt: string | null; ok: boolean } = { lastSuccessAt: null, ok: false };
  try {
    [bySection, status] = await Promise.all([
      loadSectionPages(HONGGUO_SECTIONS.map((s) => s.slug), PAGE_STEP, locale),
      getSyncStatus(),
    ]);
  } catch (err: unknown) {
    console.error('[hongguo] không đọc được Supabase:', err instanceof Error ? err.message : err);
  }

  // Ảnh bìa của mục đầu tiên nằm ngay trên màn hình: tải trước.
  if (bySection) primeCovers(bySection.get(HONGGUO_SECTIONS[0].slug)?.items ?? []);

  return (
    <div className="min-h-screen bg-[#0A0F1A] text-[#F8FAFC]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-12">
        <header className="max-w-3xl space-y-3">
          <span className="inline-block text-xs uppercase tracking-widest text-[#FF9F1C] font-bold bg-[#FF9F1C]/10 px-3 py-1 rounded-full border border-[#FF9F1C]/20">
            {t('Công khai', 'Public', '公开')}
          </span>
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight">{t('Phim ngắn Hồng Quả', 'Hongguo short dramas', '红果短剧')}</h1>
          <p className="text-sm leading-relaxed text-[#94A3B8]">
            {t(
              'Danh sách phim theo mục. Trang này không chứa video; bấm vào phim để xem chi tiết và chuyển sang trang chính thức của Hồng Quả.',
              'Titles grouped by section. This page hosts no video; open a title for details and to watch on the official Hongguo site.',
              '按分类列出剧目。本页不包含视频，点击剧目查看详情，并可前往红果官方页面观看。',
            )}
          </p>
          {status.lastSuccessAt && (
            <p className="text-xs text-[#94A3B8]">
              {t('Cập nhật lúc', 'Last updated', '更新于')} {formatTime(status.lastSuccessAt, locale)}
              {' · '}{t('làm mới mỗi 6 giờ', 'refreshed every 6 hours', '每6小时更新')}
            </p>
          )}
          <p className="text-xs text-[#94A3B8]">
            {t(
              'Hồng Quả là sản phẩm của bên thứ ba. Trang này không thuộc về, không được Hồng Quả bảo trợ hay liên kết. Ảnh bìa thuộc quyền của chủ sở hữu tương ứng. Tên và thẻ phim được dịch tự động từ tiếng Trung nên có thể chưa chính xác.',
              'Hongguo is a third-party product. This page is not owned, sponsored or affiliated with Hongguo. Cover art belongs to its respective owners. Titles and tags are machine-translated from Chinese and may be inaccurate.',
              '红果为第三方产品。本页与红果无隶属、赞助或关联关系。封面图片归其各自权利人所有。',
            )}
          </p>
        </header>

        {bySection === null ? (
          <p className="text-sm text-[#94A3B8]">
            {t('Chưa đọc được dữ liệu. Thử lại sau.', 'Data could not be loaded. Try again later.', '暂时无法读取数据，请稍后再试。')}
          </p>
        ) : (
          <>
            <nav aria-label={t('Mục', 'Sections', '分类')} className="overflow-x-auto py-1">
              <ul className="flex gap-2 whitespace-nowrap">
                {HONGGUO_SECTIONS.map((s, idx) => {
                  const total = bySection.get(s.slug)?.total ?? 0;
                  return (
                    <li key={`nav-${s.slug}`}>
                      <a href={`#hg-sec-${idx}`} className="inline-block text-xs sm:text-sm px-3 py-1.5 rounded-full border border-[#26324D] text-[#CBD5E1] hover:text-[#FF9F1C] hover:border-[#FF9F1C]/40 transition-colors">
                        {pick<string>(locale, s.title)}
                        {total > 0 && <span className="ml-1.5 text-[#94A3B8]">{total}</span>}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>

            {HONGGUO_SECTIONS.map((section, idx) => {
              const page = bySection.get(section.slug);
              return (
                <HongguoSection
                  key={`${section.kind}-${section.slug}`}
                  id={`hg-sec-${idx}`}
                  slug={section.slug}
                  title={pick<string>(locale, section.title)}
                  href={`${HONGGUO_SITE}/${section.kind}/${section.slug}`}
                  locale={locale}
                  initialItems={page?.items ?? []}
                  initialTotal={page?.total ?? 0}
                  eagerCount={idx === 0 ? 6 : 0}
                />
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
