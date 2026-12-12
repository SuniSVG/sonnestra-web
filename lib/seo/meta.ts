import type { Metadata } from 'next';
import { BRAND } from '@/config/brand';
import { env } from '@/lib/env';
import { HREFLANG, LOCALES, OG_LOCALE, type Locale } from '@/lib/i18n/config';

/**
 * Đường dẫn và thẻ SEO cho từng trang, đủ ba ngôn ngữ:
 * - Tiếng Việt: đường dẫn gốc (ví dụ /pricing).
 * - Tiếng Anh: tiền tố /en (ví dụ /en/pricing).
 * - Tiếng Trung giản thể: tiền tố /zh (ví dụ /zh/pricing).
 * Mỗi trang khai báo canonical riêng cho ngôn ngữ đang hiển thị và hreflang cho các bản còn lại.
 */
export function localizedUrls(path: string): Record<Locale, string> {
  const base = env.APP_URL.replace(/\/$/, '');
  const bare = path === '/' ? '' : path;
  return {
    vi: `${base}${bare || '/'}`,
    en: `${base}/en${bare}`,
    zh: `${base}/zh${bare}`,
  };
}

/**
 * hreflang cho mọi bản ngôn ngữ. x-default trỏ về tiếng Việt (bản chuẩn).
 * Trang chỉ có một số bản ngôn ngữ thì truyền danh sách `locales` để không khai báo bản không tồn tại.
 */
export function languageAlternates(path: string, locales: readonly Locale[] = LOCALES): Record<string, string> {
  const urls = localizedUrls(path);
  const out: Record<string, string> = {};
  for (const locale of locales) out[HREFLANG[locale]] = urls[locale];
  out['x-default'] = urls.vi;
  return out;
}

/**
 * Gộp metadata của trang với canonical, hreflang, Open Graph và Twitter theo đúng ngôn ngữ.
 * Trang không có bản ngôn ngữ đó (ví dụ trang chỉ có tiếng Việt) sẽ trỏ canonical về bản tiếng Việt.
 */
export function withSeo(meta: Metadata, path: string, locale: Locale, locales: readonly Locale[] = LOCALES): Metadata {
  const urls = localizedUrls(path);
  const available = locales.includes(locale);
  const url = available ? urls[locale] : urls.vi;
  const title = typeof meta.title === 'string' ? meta.title : undefined;
  const description = typeof meta.description === 'string' ? meta.description : undefined;
  const alternateLocales = locales.filter((l) => l !== locale).map((l) => OG_LOCALE[l]);
  return {
    ...meta,
    alternates: {
      canonical: url,
      languages: languageAlternates(path, locales),
    },
    openGraph: {
      type: 'website',
      siteName: BRAND.name,
      title,
      description,
      url,
      locale: OG_LOCALE[locale],
      alternateLocale: alternateLocales,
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
