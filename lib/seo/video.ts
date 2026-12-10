import { BRAND } from '@/config/brand';
import { isoDuration, metaDescription, videoEmbedPath, type PublicVideo } from '@/lib/public-videos/contract';
import { siteOrigin } from '@/lib/seo/site';

/**
 * Dữ liệu có cấu trúc VideoObject theo hướng dẫn của Google Search.
 * Google yêu cầu name, thumbnailUrl và uploadDate; thiếu ảnh bìa hoặc file thì không xuất (trả về null)
 * để Search Console không báo lỗi "Thiếu trường thumbnailUrl".
 */
export function videoObjectJsonLd(video: PublicVideo, pageUrl: string, en: boolean) {
  if (!video.thumbnailUrl || !video.url) return null;
  const description =
    metaDescription(video.description, 2000) ||
    (en ? `AI video "${video.title}" made with ${BRAND.name}.` : `Video AI "${video.title}" tạo bằng ${BRAND.name}.`);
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
    inLanguage: en ? 'en' : 'vi',
    ...(isoDuration(video.durationSeconds) ? { duration: isoDuration(video.durationSeconds) } : {}),
    publisher: { '@type': 'Organization', name: BRAND.name },
    interactionStatistic: [
      { '@type': 'InteractionCounter', interactionType: { '@type': 'WatchAction' }, userInteractionCount: video.viewCount },
      { '@type': 'InteractionCounter', interactionType: { '@type': 'LikeAction' }, userInteractionCount: video.likeCount },
      { '@type': 'InteractionCounter', interactionType: { '@type': 'CommentAction' }, userInteractionCount: video.commentCount },
    ],
  };
}
