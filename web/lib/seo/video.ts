import { BRAND } from '@/config/brand';
import { isoDuration, metaDescription, videoEmbedPath, type PublicVideo } from '@/lib/public-videos/contract';
import { siteOrigin } from '@/lib/seo/site';
import type { Locale } from '@/lib/i18n/config';
import { pick } from '@/lib/i18n/pick';

/**
 * Dữ liệu có cấu trúc VideoObject theo hướng dẫn của Google Search.
 * Google yêu cầu name, thumbnailUrl và uploadDate; thiếu ảnh bìa hoặc file thì không xuất (trả về null)
 * để Search Console không báo lỗi "Thiếu trường thumbnailUrl".
 */
export function videoObjectJsonLd(video: PublicVideo, pageUrl: string, locale: Locale) {
  if (!video.thumbnailUrl || !video.url) return null;
  const description =
    metaDescription(video.description, 2000) ||
    pick(locale, { vi: `Video AI "${video.title}" tạo bằng ${BRAND.name}.`, en: `AI video "${video.title}" made with ${BRAND.name}.`, zh: `使用 ${BRAND.name} 制作的 AI 视频“${video.title}”。` });
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: video.title,
    description,
    thumbnailUrl: [video.thumbnailUrl],
    uploadDate: new Date(video.createdAt).toISOString(),
    contentUrl: video.url,
    embedUrl: `${siteOrigin()}${videoEmbedPath(video)}`,
    url: pageUrl,
    inLanguage: { vi: 'vi', en: 'en', zh: 'zh-CN' }[locale],
    ...(isoDuration(video.durationSeconds) ? { duration: isoDuration(video.durationSeconds) } : {}),
    publisher: { '@type': 'Organization', name: BRAND.name },
    interactionStatistic: [
      { '@type': 'InteractionCounter', interactionType: { '@type': 'WatchAction' }, userInteractionCount: video.viewCount },
      { '@type': 'InteractionCounter', interactionType: { '@type': 'LikeAction' }, userInteractionCount: video.likeCount },
      { '@type': 'InteractionCounter', interactionType: { '@type': 'CommentAction' }, userInteractionCount: video.commentCount },
    ],
  };
}
