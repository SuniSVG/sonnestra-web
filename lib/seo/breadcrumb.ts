import type { Locale } from '@/lib/i18n/config';
import { LOCALE_PREFIX } from '@/lib/i18n/config';

/** Hàm thuần (không đọc env), dùng được cả ở server lẫn client. */

export interface Crumb {
  /** Nhãn đã được dịch theo ngôn ngữ đang hiển thị */
  label: string;
  /** Đường dẫn gốc, không có tiền tố ngôn ngữ (ví dụ /pricing) */
  path: string;
}

/** Nhãn "Trang chủ" theo từng ngôn ngữ. */
export const HOME_LABEL: Record<Locale, string> = { vi: 'Trang chủ', en: 'Home', zh: '首页' };

/** Tạo BreadcrumbList (JSON-LD). Trang chủ luôn là mục đầu tiên; URL theo đúng ngôn ngữ đang xem. */
export function breadcrumbJsonLd(origin: string, locale: Locale, items: Crumb[]) {
  const trail: Crumb[] = [{ label: HOME_LABEL[locale], path: '/' }, ...items];
  const base = origin.replace(/\/$/, '');
  const urlOf = (path: string) => {
    const bare = path === '/' ? '' : path;
    const full = `${LOCALE_PREFIX[locale]}${bare}`;
    return `${base}${full || '/'}`;
  };
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.label,
      item: urlOf(c.path),
    })),
  };
}
