/** Hàm thuần (không đọc env), dùng được cả ở server lẫn client. */

export interface Crumb {
  /** Nhãn đã được dịch theo ngôn ngữ đang hiển thị */
  label: string;
  /** Đường dẫn gốc, không có tiền tố /en (ví dụ /pricing) */
  path: string;
}

/** Tạo BreadcrumbList (JSON-LD). Trang chủ luôn là mục đầu tiên; URL theo đúng ngôn ngữ đang xem. */
export function breadcrumbJsonLd(origin: string, en: boolean, items: Crumb[]) {
  const trail: Crumb[] = [{ label: en ? 'Home' : 'Trang chủ', path: '/' }, ...items];
  const base = origin.replace(/\/$/, '');
  const urlOf = (path: string) => {
    const bare = path === '/' ? '' : path;
    return en ? `${base}/en${bare}` : `${base}${bare || '/'}`;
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
