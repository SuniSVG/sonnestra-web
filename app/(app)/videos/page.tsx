import React from 'react';
import type { Metadata } from 'next';
import PublicVideosBrowser, { type ListResponse } from '@/components/public-videos/PublicVideosBrowser';
import { getLocale } from '@/lib/i18n/server';
import { localizedUrls, withSeo } from '@/lib/seo/meta';
import { siteOrigin } from '@/lib/seo/site';
import { breadcrumbJsonLd } from '@/lib/seo/breadcrumb';
import { jsonLdString } from '@/lib/seo/json-ld';
import { listPublicVideos } from '@/lib/public-videos/db';
import { videoPath } from '@/lib/public-videos/contract';

/** Thư viện video công khai: mở cho Google lập chỉ mục (layout (app) mặc định chặn). */
export async function generateMetadata(): Promise<Metadata> {
  const en = (await getLocale()) === 'en';
  return withSeo(
    {
      robots: {
        index: true,
        follow: true,
        googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
      },
      title: en ? 'AI Video Library - Made with SONNESTRA' : 'Thư viện video AI - Tạo bằng SONNESTRA',
      description: en
        ? 'Watch AI-generated videos made with SONNESTRA: product ads, short stories, fashion lookbooks and more. Free to watch, no sign-up.'
        : 'Xem video AI tạo bằng SONNESTRA: quảng cáo sản phẩm, video kể chuyện, lookbook thời trang và nhiều hơn nữa. Xem miễn phí, không cần đăng ký.',
    },
    '/videos',
    en
  );
}

export default async function PublicVideosPage() {
  const en = (await getLocale()) === 'en';

  // Trang đầu dựng ở server (thịnh hành, không cá nhân hóa). Lỗi ở đây không làm hỏng trang:
  // trình duyệt vẫn tự tải danh sách như trước.
  let initial: ListResponse | null = null;
  try {
    const first = await listPublicVideos({ userId: null, sort: 'for-you', q: '', offset: 0 });
    initial = { videos: first.videos, nextOffset: first.nextOffset, signedIn: false, personalized: false };
  } catch (err: unknown) {
    console.error('[videos] không dựng sẵn được danh sách:', err instanceof Error ? err.message : err);
  }

  const pageUrl = localizedUrls('/videos')[en ? 'en' : 'vi'];
  const collectionJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: en ? 'AI Video Library' : 'Thư viện video AI',
    url: pageUrl,
    inLanguage: en ? 'en' : 'vi',
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: (initial?.videos ?? []).map((video, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: localizedUrls(videoPath(video))[en ? 'en' : 'vi'],
        name: video.title,
      })),
    },
  };
  const crumbs = breadcrumbJsonLd(siteOrigin(), en, [{ label: en ? 'Videos' : 'Video', path: '/videos' }]);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(collectionJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(crumbs) }} />
      <PublicVideosBrowser initial={initial} />
    </>
  );
}
