import { MetadataRoute } from 'next';
import { env } from '@/lib/env';

/**
 * robots.txt ai cũng đọc được, nên KHÔNG liệt kê đường dẫn riêng tư (/admin, /api, /auth...) ở đây:
 * làm vậy chỉ chỉ đường cho kẻ xấu. Việc chặn lập chỉ mục được làm bằng cách khác:
 *  - /admin, /api, /_sb: header X-Robots-Tag trong next.config.ts
 *  - /auth và khu vực sau đăng nhập: metadata robots noindex trong layout tương ứng
 * Cả hai ngôn ngữ (có và không có tiền tố /en) dùng chung các lớp này.
 */
export default function robots(): MetadataRoute.Robots {
  const base = env.APP_URL.replace(/\/$/, '');
  return {
    rules: [{ userAgent: '*', allow: '/' }],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
