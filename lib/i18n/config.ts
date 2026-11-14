/** Ngôn ngữ được hỗ trợ. */
export const LOCALES = ['vi', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

/** Ngôn ngữ mặc định khi không xác định được quốc gia (ví dụ môi trường phát triển). */
export const DEFAULT_LOCALE: Locale = 'vi';

/** Cookie lưu lựa chọn ngôn ngữ của người dùng. Có cookie thì luôn ưu tiên hơn IP. */
export const LOCALE_COOKIE = 'sn_locale';

/** Header nội bộ middleware gắn vào request để server component đọc được ngôn ngữ. */
export const LOCALE_HEADER = 'x-sn-locale';

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

/**
 * Quyết định ngôn ngữ:
 * 1. Cookie do người dùng chọn (nếu có).
 * 2. Người dùng ở Việt Nam (IP) → tiếng Việt.
 * 3. Quốc gia khác → tiếng Anh.
 * 4. Không xác định được quốc gia → tiếng Việt.
 */
export function resolveLocale(cookieValue: string | undefined, countryCode: string | undefined): Locale {
  if (isLocale(cookieValue)) return cookieValue;
  if (!countryCode) return DEFAULT_LOCALE;
  return countryCode.trim().toUpperCase() === 'VN' ? 'vi' : 'en';
}
