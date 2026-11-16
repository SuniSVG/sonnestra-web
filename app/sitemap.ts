import { MetadataRoute } from 'next';
import { languageAlternates, localizedUrls } from '@/lib/seo/meta';

/** Ngày sửa đổi cố định theo nhóm trang, không dùng thời điểm hiện tại để công cụ tìm kiếm không thấy trang "đổi" liên tục. */
const LAST_CONTENT_UPDATE = new Date('2026-11-13');
const LAST_LEGAL_UPDATE = new Date('2026-11-12');

type PageSpec = { path: string; lastModified: Date; changeFrequency: NonNullable<MetadataRoute.Sitemap[number]['changeFrequency']>; priority: number };

const PAGES: PageSpec[] = [
  { path: '/', lastModified: LAST_CONTENT_UPDATE, changeFrequency: 'weekly', priority: 1.0 },
  { path: '/pricing', lastModified: LAST_CONTENT_UPDATE, changeFrequency: 'weekly', priority: 0.9 },
  { path: '/products', lastModified: LAST_CONTENT_UPDATE, changeFrequency: 'weekly', priority: 0.8 },
  { path: '/free-ai-video', lastModified: LAST_CONTENT_UPDATE, changeFrequency: 'weekly', priority: 0.9 },
  { path: '/tao-video-ai', lastModified: LAST_CONTENT_UPDATE, changeFrequency: 'weekly', priority: 0.9 },
  { path: '/image-to-video-ai', lastModified: LAST_CONTENT_UPDATE, changeFrequency: 'weekly', priority: 0.8 },
  { path: '/voice', lastModified: LAST_CONTENT_UPDATE, changeFrequency: 'monthly', priority: 0.6 },
  { path: '/updates', lastModified: LAST_CONTENT_UPDATE, changeFrequency: 'weekly', priority: 0.6 },
  { path: '/contact', lastModified: LAST_CONTENT_UPDATE, changeFrequency: 'monthly', priority: 0.5 },
  { path: '/terms', lastModified: LAST_LEGAL_UPDATE, changeFrequency: 'monthly', priority: 0.4 },
  { path: '/privacy', lastModified: LAST_LEGAL_UPDATE, changeFrequency: 'monthly', priority: 0.4 },
  { path: '/refund', lastModified: LAST_LEGAL_UPDATE, changeFrequency: 'monthly', priority: 0.4 },
  { path: '/content-policy', lastModified: LAST_LEGAL_UPDATE, changeFrequency: 'monthly', priority: 0.4 },
  { path: '/policies', lastModified: LAST_LEGAL_UPDATE, changeFrequency: 'monthly', priority: 0.4 },
  { path: '/security', lastModified: LAST_LEGAL_UPDATE, changeFrequency: 'monthly', priority: 0.4 },
  { path: '/cookies', lastModified: LAST_LEGAL_UPDATE, changeFrequency: 'monthly', priority: 0.3 },
  { path: '/copyright', lastModified: LAST_LEGAL_UPDATE, changeFrequency: 'monthly', priority: 0.3 },
  { path: '/ai-disclosure', lastModified: LAST_LEGAL_UPDATE, changeFrequency: 'monthly', priority: 0.3 },
];

/** Mỗi trang có hai địa chỉ (vi và en), và cả hai đều khai báo hreflang với nhau. */
export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.flatMap((page) => {
    const urls = localizedUrls(page.path);
    const alternates = { languages: languageAlternates(page.path) };
    return [urls.vi, urls.en].map((url) => ({
      url,
      lastModified: page.lastModified,
      changeFrequency: page.changeFrequency,
      priority: page.priority,
      alternates,
    }));
  });
}
