import React, { cache } from 'react';
import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import Link from '@/components/i18n/LocalizedLink';
import { Play, Sparkles } from 'lucide-react';
import PublicVideoViewer from '@/components/public-videos/PublicVideoViewer';
import { getLocale } from '@/lib/i18n/server';
import { localizedUrls, withSeo } from '@/lib/seo/meta';
import { siteOrigin } from '@/lib/seo/site';
import { breadcrumbJsonLd } from '@/lib/seo/breadcrumb';
import { jsonLdString } from '@/lib/seo/json-ld';
import { videoObjectJsonLd } from '@/lib/seo/video';
import { getPublicVideo, relatedPublicVideos } from '@/lib/public-videos/db';
import {
  formatDuration,
  metaDescription,
  parseVideoSegment,
  videoPath,
  videoSegment,
  type PublicVideo,
} from '@/lib/public-videos/contract';
import { BRAND } from '@/config/brand';
import { LOCALE_PREFIX, type Locale } from '@/lib/i18n/config';
import { pick } from '@/lib/i18n/pick';

type Params = Promise<{ id: string }>;
type Search = Promise<Record<string, string | string[] | undefined>>;

/** Đọc video một lần cho cả generateMetadata lẫn trang (React cache trong cùng một yêu cầu). */
const loadVideo = cache(async (segment: string): Promise<PublicVideo | null> => {
  const id = parseVideoSegment(segment);
  if (!id) return null;
  return getPublicVideo(id, null);
});

function describe(video: PublicVideo, locale: Locale): string {
  const fallback: Record<Locale, string> = {
    vi: `Xem "${video.title}", video AI tạo bằng ${BRAND.name}. Tạo video tương tự từ văn bản hoặc hình ảnh chỉ trong vài phút.`,
    en: `Watch "${video.title}", an AI video made with ${BRAND.name}. Create a video like this from text or an image in minutes.`,
    zh: `观看《${video.title}》，这是使用 ${BRAND.name} 制作的 AI 视频。只需几分钟，即可通过文字或图片生成类似视频。`,
  };
  return metaDescription(video.description) || fallback[locale];
}

const TITLE_SUFFIX: Record<Locale, string> = { vi: 'Video AI', en: 'AI video', zh: 'AI 视频' };

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const locale = await getLocale();
  const en = locale !== 'vi';
  const video = await loadVideo(id);
  if (!video) return { title: pick(locale, { en: 'Video not found', vi: 'Không tìm thấy video' }), robots: { index: false, follow: true } };

  const description = describe(video, locale);
  const pageUrl = localizedUrls(videoPath(video))[locale];
  return withSeo(
    {
      robots: {
        index: true,
        follow: true,
        googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
      },
      title: `${video.title} - ${TITLE_SUFFIX[locale]} | ${BRAND.name}`,
      description,
      openGraph: {
        type: 'video.other',
        title: video.title,
        description,
        url: pageUrl,
        ...(video.thumbnailUrl ? { images: [{ url: video.thumbnailUrl, alt: video.title }] } : {}),
        ...(video.url ? { videos: [{ url: video.url, secureUrl: video.url, type: 'video/mp4' }] } : {}),
      },
      twitter: {
        card: 'summary_large_image',
        title: video.title,
        description,
        ...(video.thumbnailUrl ? { images: [video.thumbnailUrl] } : {}),
      },
    },
    videoPath(video),
    locale
  );
}

export default async function PublicVideoPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  const { id } = await params;
  const locale = await getLocale();
  const en = locale !== 'vi';
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));

  const video = await loadVideo(id);
  if (!video) notFound();

  // Link cũ (/videos/<uuid>) hoặc slug đã đổi theo tiêu đề mới: chuyển 301 sang đường dẫn chuẩn,
  // giữ nguyên ?sort=&q= để trình xem vuốt ngang mở đúng danh sách.
  if (decodeURIComponent(id) !== videoSegment(video)) {
    const sp = new URLSearchParams();
    for (const [k, val] of Object.entries(await searchParams)) {
      if (typeof val === 'string') sp.set(k, val);
    }
    const qs = sp.toString();
    permanentRedirect(`${LOCALE_PREFIX[locale]}${videoPath(video)}${qs ? `?${qs}` : ''}`);
  }

  let related: PublicVideo[] = [];
  try {
    related = await relatedPublicVideos(video.id, 12);
  } catch (err: unknown) {
    console.error('[videos/id] không tải được video liên quan:', err instanceof Error ? err.message : err);
  }

  const pageUrl = localizedUrls(videoPath(video))[locale];
  const videoLd = videoObjectJsonLd(video, pageUrl, locale);
  const crumbs = breadcrumbJsonLd(siteOrigin(), locale, [
    { label: pick(locale, { en: 'Videos', vi: 'Video' }), path: '/videos' },
    { label: video.title, path: videoPath(video) },
  ]);

  return (
    <>
      {videoLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(videoLd) }} />}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(crumbs) }} />

      <PublicVideoViewer initial={video} />

      {/* Phần dựng ở server: lời mời tạo video và link thường tới các video khác, để Google đi tiếp được
          (trình xem vuốt ngang ở trên không dùng thẻ <a>). */}
      <section className="bg-[#0A0F1A] text-[#F8FAFC] pb-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#8B5CF6]/30 bg-[#121B2E] p-5">
            <div>
              <p className="font-semibold">{v('Muốn có video như thế này?', 'Want a video like this?')}</p>
              <p className="mt-1 text-sm text-[#94A3B8]">
                {v(
                  `Tạo video AI từ văn bản hoặc ảnh sản phẩm với ${BRAND.name}. Có lượt miễn phí mỗi ngày.`,
                  `Make AI videos from text or a product photo with ${BRAND.name}. Free daily credits included.`
                )}
              </p>
            </div>
            <Link
              href="/create"
              className="btn-glow inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold"
            >
              <Sparkles className="w-4 h-4" />
              {v('Tạo video miễn phí', 'Create a free video')}
            </Link>
          </div>

          {related.length > 0 && (
            <>
              <h2 className="mt-10 mb-4 text-lg font-bold">{v('Video khác', 'More videos')}</h2>
              <ul className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {related.map((r) => {
                  const d = formatDuration(r.durationSeconds);
                  return (
                    <li key={r.id}>
                      <Link href={videoPath(r)} className="group block overflow-hidden surface card-interactive">
                        <div className="relative aspect-video bg-[#0B1220]">
                          {r.thumbnailUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={r.thumbnailUrl} alt={r.title} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
                          ) : (
                            <span className="absolute inset-0 flex items-center justify-center">
                              <Play className="w-5 h-5 text-[#64748B]" />
                            </span>
                          )}
                          {d && (
                            <span className="absolute bottom-1.5 right-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[11px] text-white">{d}</span>
                          )}
                        </div>
                        <p className="p-3 text-sm font-medium leading-snug line-clamp-2">{r.title}</p>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      </section>
    </>
  );
}
