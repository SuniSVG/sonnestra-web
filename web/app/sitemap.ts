import { MetadataRoute } from 'next';
import { languageAlternates, localizedUrls } from '@/lib/seo/meta';
import { PAGE_SEO, type PageKey } from '@/lib/seo/pages';
import { SERVICES, servicePath } from '@/lib/seo/services';
import { LOCALES } from '@/lib/i18n/config';

/** Ngày sửa đổi cố định theo nhóm trang, không dùng thời điểm hiện tại để công cụ tìm kiếm không thấy trang "đổi" liên tục. */
const LAST_CONTENT_UPDATE = new Date('2026-12-10');
const LAST_LEGAL_UPDATE = new Date('2026-11-12');

type Freq = NonNullable<MetadataRoute.Sitemap[number]['changeFrequency']>;
type SitemapMeta = { lastModified: Date; changeFrequency: Freq; priority: number };

/** Thông số sitemap cho từng trang công khai. Trang không có ở đây thì không đưa vào sitemap. */
const SITEMAP_META: Partial<Record<PageKey, SitemapMeta>> = {
  home: { lastModified: LAST_CONTENT_UPDATE, changeFrequency: 'weekly', priority: 1.0 },
  pricing: { lastModified: LAST_CONTENT_UPDATE, changeFrequency: 'weekly', priority: 0.9 },
  products: { lastModified: LAST_CONTENT_UPDATE, changeFrequency: 'weekly', priority: 0.8 },
  // Thư viện video công khai. Từng trang video nằm trong /video-sitemap.xml (có thẻ video:video).
  videos: { lastModified: LAST_CONTENT_UPDATE, changeFrequency: 'daily', priority: 0.8 },
  voice: { lastModified: LAST_CONTENT_UPDATE, changeFrequency: 'monthly', priority: 0.6 },
  updates: { lastModified: LAST_CONTENT_UPDATE, changeFrequency: 'weekly', priority: 0.6 },
  mcp: { lastModified: LAST_CONTENT_UPDATE, changeFrequency: 'monthly', priority: 0.5 },
  platform: { lastModified: LAST_CONTENT_UPDATE, changeFrequency: 'monthly', priority: 0.5 },
  chat: { lastModified: LAST_CONTENT_UPDATE, changeFrequency: 'weekly', priority: 0.8 },
  pixelTool: { lastModified: LAST_CONTENT_UPDATE, changeFrequency: 'monthly', priority: 0.4 },
  services: { lastModified: LAST_CONTENT_UPDATE, changeFrequency: 'weekly', priority: 0.9 },
  imageCompressor: { lastModified: LAST_CONTENT_UPDATE, changeFrequency: 'monthly', priority: 0.6 },
  terms: { lastModified: LAST_LEGAL_UPDATE, changeFrequency: 'monthly', priority: 0.4 },
  privacy: { lastModified: LAST_LEGAL_UPDATE, changeFrequency: 'monthly', priority: 0.4 },
  refund: { lastModified: LAST_LEGAL_UPDATE, changeFrequency: 'monthly', priority: 0.4 },
  contentPolicy: { lastModified: LAST_LEGAL_UPDATE, changeFrequency: 'monthly', priority: 0.4 },
  policies: { lastModified: LAST_LEGAL_UPDATE, changeFrequency: 'monthly', priority: 0.4 },
  security: { lastModified: LAST_LEGAL_UPDATE, changeFrequency: 'monthly', priority: 0.4 },
  cookies: { lastModified: LAST_LEGAL_UPDATE, changeFrequency: 'monthly', priority: 0.3 },
  copyright: { lastModified: LAST_LEGAL_UPDATE, changeFrequency: 'monthly', priority: 0.3 },
  aiDisclosure: { lastModified: LAST_LEGAL_UPDATE, changeFrequency: 'monthly', priority: 0.3 },
};

/**
 * Mỗi trang có một mục cho từng ngôn ngữ có nội dung thật (vi, en, zh).
 * Mọi mục đều khai báo hreflang tới các bản còn lại, và x-default trỏ về tiếng Việt.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const serviceEntries: MetadataRoute.Sitemap = SERVICES.flatMap((svc) => {
    const path = servicePath(svc.slug);
    const urls = localizedUrls(path);
    const alternates = { languages: languageAlternates(path, LOCALES) };
    return LOCALES.map((locale) => ({
      url: urls[locale],
      lastModified: LAST_CONTENT_UPDATE,
      changeFrequency: 'monthly' as const,
      priority: svc.free ? 0.8 : 0.7,
      alternates,
    }));
  });
  const pageEntries = (Object.keys(SITEMAP_META) as PageKey[]).flatMap((key) => {
    const meta = SITEMAP_META[key]!;
    const page = PAGE_SEO[key];
    const urls = localizedUrls(page.path);
    const alternates = { languages: languageAlternates(page.path, page.locales) };
    return page.locales.map((locale) => ({
      url: urls[locale],
      lastModified: meta.lastModified,
      changeFrequency: meta.changeFrequency,
      priority: meta.priority,
      alternates,
    }));
  });
  return [...pageEntries, ...serviceEntries];
}
