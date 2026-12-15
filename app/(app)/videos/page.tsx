import React from 'react';
import type { Metadata } from 'next';
import PublicVideosBrowser, { type ListResponse } from '@/components/public-videos/PublicVideosBrowser';
import { getLocale } from '@/lib/i18n/server';
import { localizedUrls } from '@/lib/seo/meta';
import { pageSeo } from '@/lib/seo/pages';
import { siteOrigin } from '@/lib/seo/site';
import { breadcrumbJsonLd } from '@/lib/seo/breadcrumb';
import { jsonLdString } from '@/lib/seo/json-ld';
import { listPublicVideos } from '@/lib/public-videos/db';
import { videoPath } from '@/lib/public-videos/contract';
import { pick } from '@/lib/i18n/pick';

/** Thư viện video công khai: mở cho Google lập chỉ mục (layout (app) mặc định chặn). */
export async function generateMetadata(): Promise<Metadata> {
  return pageSeo('videos', await getLocale());
}

export default async function PublicVideosPage() {
  const locale = await getLocale();
  

  // Trang đầu dựng ở server (thịnh hành, không cá nhân hóa). Lỗi ở đây không làm hỏng trang:
  // trình duyệt vẫn tự tải danh sách như trước.
  let initial: ListResponse | null = null;
  try {
    const first = await listPublicVideos({ userId: null, sort: 'for-you', q: '', offset: 0 });
    initial = { videos: first.videos, nextOffset: first.nextOffset, signedIn: false, personalized: false };
  } catch (err: unknown) {
    console.error('[videos] không dựng sẵn được danh sách:', err instanceof Error ? err.message : err);
  }

  const pageUrl = localizedUrls('/videos')[locale];
  const collectionJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: pick(locale, { en: 'AI Video Library', vi: 'Thư viện video AI' }),
    url: pageUrl,
    inLanguage: pick(locale, { en: 'en', vi: 'vi' }),
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: (initial?.videos ?? []).map((video, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: localizedUrls(videoPath(video))[locale],
        name: video.title,
      })),
    },
  };
  const crumbs = breadcrumbJsonLd(siteOrigin(), locale, [{ label: pick(locale, { en: 'Videos', vi: 'Video' }), path: '/videos' }]);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(collectionJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(crumbs) }} />
      <PublicVideosBrowser initial={initial} />
    </>
  );
}
