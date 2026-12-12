/** Ngôn ngữ được hỗ trợ: Việt (gốc, không tiền tố), Anh (/en), Trung giản thể (/zh). */
export const LOCALES = ['vi', 'en', 'zh'] as const;
export type Locale = (typeof LOCALES)[number];

/** Ngôn ngữ mặc định khi không xác định được quốc gia (ví dụ môi trường phát triển). */
export const DEFAULT_LOCALE: Locale = 'vi';

/** Tiền tố URL cho từng ngôn ngữ. Tiếng Việt là bản chuẩn nên không có tiền tố. */
export const LOCALE_PREFIX: Record<Locale, string> = { vi: '', en: '/en', zh: '/zh' };

/** Thẻ lang của HTML và hreflang. Tiếng Trung dùng zh-CN (giản thể). */
export const HTML_LANG: Record<Locale, string> = { vi: 'vi', en: 'en', zh: 'zh-CN' };

/** Mã locale của Open Graph (og:locale). */
export const OG_LOCALE: Record<Locale, string> = { vi: 'vi_VN', en: 'en_US', zh: 'zh_CN' };

/** hreflang cho từng ngôn ngữ trong thẻ <link rel="alternate">. */
export const HREFLANG: Record<Locale, string> = { vi: 'vi-VN', en: 'en-US', zh: 'zh-CN' };

/** Cookie lưu lựa chọn ngôn ngữ của người dùng. Có cookie thì luôn ưu tiên hơn IP. */
export const LOCALE_COOKIE = 'sn_locale';

/** Header nội bộ middleware gắn vào request để server component đọc được ngôn ngữ. */
export const LOCALE_HEADER = 'x-sn-locale';

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

/** Đọc ngôn ngữ từ tiền tố đường dẫn (/en/..., /zh/...). Không có tiền tố thì trả về null. */
export function localeFromPathPrefix(pathname: string): Locale | null {
  const m = pathname.match(/^\/(en|zh|vi)(?=\/|$)/);
  return m ? (m[1] as Locale) : null;
}

/**
 * Quyết định ngôn ngữ khi không có tiền tố và chưa có cookie:
 * 1. Cookie do người dùng chọn (nếu có).
 * 2. Việt Nam → tiếng Việt.
 * 3. Trung Quốc, Đài Loan, Hồng Kông, Ma Cao, Singapore → tiếng Trung.
 * 4. Quốc gia khác → tiếng Anh.
 * 5. Không xác định được quốc gia → tiếng Việt.
 */
export function resolveLocale(cookieValue: string | undefined, countryCode: string | undefined): Locale {
  if (isLocale(cookieValue)) return cookieValue;
  if (!countryCode) return DEFAULT_LOCALE;
  const cc = countryCode.trim().toUpperCase();
  if (cc === 'VN') return 'vi';
  if (['CN', 'TW', 'HK', 'MO', 'SG'].includes(cc)) return 'zh';
  return 'en';
}

/**
 * Thêm tiền tố ngôn ngữ (/en hoặc /zh) cho đường dẫn nội bộ khi người dùng không xem tiếng Việt.
 * API, đường dẫn tuyệt đối có giao thức, liên kết neo (#) và đường dẫn đã có tiền tố thì giữ nguyên.
 */
export function localizePath(href: string, locale: Locale): string {
  if (locale === 'vi' || !href.startsWith('/') || href.startsWith('//')) return href;
  if (href.startsWith('/api/')) return href;
  if (localeFromPathPrefix(href)) return href;
  return href === '/' ? LOCALE_PREFIX[locale] : `${LOCALE_PREFIX[locale]}${href}`;
}

/** Bỏ tiền tố ngôn ngữ (/en hoặc /zh) khỏi đường dẫn, dùng để so sánh mục menu đang chọn. */
export function stripLocalePrefix(pathname: string): string {
  return pathname.replace(/^\/(en|zh)(?=\/|$)/, '') || '/';
}
