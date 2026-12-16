import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { getLocale } from '@/lib/i18n/server';
import { pick } from '@/lib/i18n/pick';
import type { Locale } from '@/lib/i18n/config';
import { HONGGUO_SECTIONS, HONGGUO_SITE } from '@/config/hongguo';
import { findSeries, type HongguoItem } from '@/lib/hongguo/catalog';
import { localizeItemsToVi, translateZhToVi } from '@/lib/hongguo/translate';
import { formatDuration, formatApproxTotal } from '@/lib/hongguo/format';

export const revalidate = 3600;

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return { title: 'Phim Hồng Quả' };
  const locale = await getLocale();
  const item = await findSeries(id, HONGGUO_SECTIONS);
  const title = item?.title || pick<string>(locale, { vi: 'Phim ngắn Hồng Quả', en: 'Hongguo short drama', zh: '红果短剧' });
  return {
    title: `${title} - ${pick<string>(locale, { vi: 'Phim Hồng Quả', en: 'Hongguo', zh: '红果短剧' })}`,
    description: item?.desc ? item.desc.slice(0, 160) : undefined,
  };
}

export default async function HongguoDetailPage({ params }: { params: Params }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();

  const locale = await getLocale();
  const t = (vi: string, en: string, zh: string) => pick<string>(locale, { vi, en, zh });

  const found = await findSeries(id, HONGGUO_SECTIONS);
  if (!found) notFound();

  // Chỉ dịch khi xem bản tiếng Việt. Giữ nguyên chữ gốc ở các ngôn ngữ khác.
  let item: HongguoItem = found;
  let desc = found.desc;
  if (locale === 'vi') {
    [item] = await localizeItemsToVi([found]);
    if (desc) [desc] = await translateZhToVi([desc]);
  }

  const n = item.episodeCount;
  const perEp = item.epDurationSec;
  const eps = Array.from({ length: n }, (_, i) => i + 1);
  const officialUrl = found.url; // trang chính thức, nơi người xem thực sự xem phim

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-8 md:py-12 space-y-10">
        <nav aria-label="breadcrumb" className="text-xs text-[#94A3B8] flex items-center gap-1.5">
          <Link href="/hongguo" className="hover:text-[#FF9F1C]">{t('Phim Hồng Quả', 'Hongguo dramas', '红果短剧')}</Link>
          <span>/</span>
          <span className="text-[#CBD5E1] truncate">{item.title || `#${item.id}`}</span>
        </nav>

        <section className="flex flex-col sm:flex-row gap-6 md:gap-8">
          <div className="relative shrink-0 w-44 sm:w-56 aspect-[3/4] rounded-2xl overflow-hidden bg-[#1E293B] border border-[#26324D] mx-auto sm:mx-0">
            {item.cover && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={item.cover}
                alt={item.title}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}
          </div>

          <div className="flex-1 min-w-0 space-y-4">
            <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight">{item.title || `#${item.id}`}</h1>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              {item.score && (
                <span className="px-2.5 py-1 rounded-md bg-[#FF9F1C]/15 text-[#FF9F1C] font-semibold">
                  ★ {item.score}
                </span>
              )}
              {n > 0 && (
                <span className="px-2.5 py-1 rounded-md bg-[#1E293B] text-[#CBD5E1]">
                  {t(`Toàn ${n} tập`, `${n} episodes`, `共${n}集`)}
                </span>
              )}
              {perEp > 0 && (
                <span className="px-2.5 py-1 rounded-md bg-[#1E293B] text-[#CBD5E1] tabular-nums">
                  {t(`${formatDuration(perEp)}/tập`, `${formatDuration(perEp)}/ep`, `每集${formatDuration(perEp)}`)}
                </span>
              )}
              {perEp > 0 && n > 0 && (
                <span className="px-2.5 py-1 rounded-md bg-[#1E293B] text-[#CBD5E1]">
                  {formatApproxTotal(perEp * n)}
                </span>
              )}
            </div>

            {item.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {item.tags.map((tag, i) => (
                  <span key={`${tag}-${i}`} className="text-xs px-2 py-0.5 rounded bg-[#1E293B] text-[#94A3B8]">{tag}</span>
                ))}
              </div>
            )}

            {desc && (
              <p className="text-sm leading-relaxed text-[#94A3B8] line-clamp-5">{desc}</p>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FF9F1C] text-[#0B1220] font-bold hover:brightness-110 transition"
              >
                ▶ {t('Xem trên trang chính thức', 'Watch on official site', '在官方页面观看')}
              </a>
              <Link
                href="/hongguo"
                className="inline-flex items-center px-5 py-3 rounded-full border border-[#26324D] text-[#CBD5E1] hover:text-[#FF9F1C] transition"
              >
                {t('Quay lại danh sách', 'Back to list', '返回列表')}
              </Link>
            </div>
          </div>
        </section>

        {n > 0 && (
          <section className="space-y-4">
            <h2 className="text-lg font-bold">{t('Chọn tập', 'Episodes', '选集')}</h2>
            <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2">
              {eps.map((ep) => (
                <a
                  key={ep}
                  href={officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={t(`Tập ${ep}: mở trang chính thức`, `Episode ${ep}: open official page`, `第${ep}集：打开官方页面`)}
                  className="text-center text-sm tabular-nums py-2.5 rounded-lg bg-[#1E293B] text-[#F8FAFC] hover:bg-[#FF9F1C] hover:text-[#0B1220] transition-colors"
                >
                  {ep}
                </a>
              ))}
            </div>
            <p className="text-xs text-[#94A3B8]">
              {t(
                'Bấm số tập sẽ mở trang chính thức của Hồng Quả. Trang này không chứa video.',
                'Tapping an episode opens the official Hongguo page. This page hosts no video.',
                '点击集数将打开红果官方页面。本页不包含视频。',
              )}
            </p>
          </section>
        )}

        <p className="text-xs text-[#94A3B8] leading-relaxed">
          {t(
            'Hồng Quả là sản phẩm của bên thứ ba. Trang này không thuộc về, không được Hồng Quả bảo trợ hay liên kết. Tên, thẻ và mô tả được dịch tự động nên có thể chưa chính xác.',
            'Hongguo is a third-party product. This page is not owned, sponsored or affiliated with Hongguo. Titles, tags and descriptions are machine-translated and may be inaccurate.',
            '红果为第三方产品。本页与红果无隶属、赞助或关联关系。',
          )}
        </p>
      </main>
      <Footer />
    </div>
  );
}
