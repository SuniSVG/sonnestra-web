import type { Metadata } from 'next';
import { BRAND } from '@/config/brand';
import { env } from '@/lib/env';

/**
 * Đường dẫn và thẻ SEO cho từng trang.
 * - Tiếng Việt: đường dẫn gốc (ví dụ /pricing).
 * - Tiếng Anh: thêm tiền tố /en (ví dụ /en/pricing).
 * Mỗi trang khai báo canonical riêng cho ngôn ngữ đang hiển thị và hreflang cho cả hai bản.
 */
export function localizedUrls(path: string) {
  const base = env.APP_URL.replace(/\/$/, '');
  const bare = path === '/' ? '' : path;
  return {
    vi: `${base}${bare || '/'}`,
    en: `${base}/en${bare}`,
  };
}

export function languageAlternates(path: string) {
  const urls = localizedUrls(path);
  return {
    'vi-VN': urls.vi,
    'en-US': urls.en,
    'x-default': urls.vi,
  };
}

/** Gộp metadata của trang với canonical, hreflang, Open Graph và Twitter theo đúng ngôn ngữ. */
export function withSeo(meta: Metadata, path: string, en: boolean): Metadata {
  const urls = localizedUrls(path);
  const url = en ? urls.en : urls.vi;
  const title = typeof meta.title === 'string' ? meta.title : undefined;
  const description = typeof meta.description === 'string' ? meta.description : undefined;
  return {
    ...meta,
    alternates: {
      canonical: url,
      languages: languageAlternates(path),
    },
    openGraph: {
      type: 'website',
      siteName: BRAND.name,
      title,
      description,
      url,
      locale: en ? 'en_US' : 'vi_VN',
      alternateLocale: en ? ['vi_VN'] : ['en_US'],
      ...(meta.openGraph ?? {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      ...(meta.twitter ?? {}),
    },
  };
}
