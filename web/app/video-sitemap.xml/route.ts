import { listSitemapVideos } from '@/lib/public-videos/db';
import { languageAlternates, localizedUrls } from '@/lib/seo/meta';
import { LOCALES } from '@/lib/i18n/config';
import { metaDescription, videoPath, videoEmbedPath } from '@/lib/public-videos/contract';
import { siteOrigin } from '@/lib/seo/site';

/**
 * Video sitemap (https://developers.google.com/search/docs/appearance/video): mỗi video công khai có
 * ba trang (vi, en, zh), mỗi trang khai báo video:video và hreflang. Video chưa có ảnh bìa hoặc chưa có
 * link file bị bỏ qua, vì Google không nhận mục video thiếu thumbnail_loc.
 * Làm mới mỗi giờ; video mới đăng sẽ xuất hiện trong vòng một giờ.
 */
export const revalidate = 3600;

function xml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
    // Ký tự điều khiển không hợp lệ trong XML 1.0
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
}

export async function GET() {
  let entries = '';
  try {
    const videos = await listSitemapVideos();
    for (const video of videos) {
      if (!video.thumbnailUrl || !video.url) continue;
      const path = videoPath(video);
      const urls = localizedUrls(path);
      const alternates = Object.entries(languageAlternates(path))
        .map(([lang, href]) => `    <xhtml:link rel="alternate" hreflang="${lang}" href="${xml(href)}"/>`)
        .join('\n');
      const duration =
        video.durationSeconds && video.durationSeconds >= 1 && video.durationSeconds <= 28800
          ? `\n      <video:duration>${Math.round(video.durationSeconds)}</video:duration>`
          : '';
      const description = metaDescription(video.description, 2048) || video.title;
      for (const locale of LOCALES) {
        const loc = urls[locale];
        entries += `  <url>
    <loc>${xml(loc)}</loc>
${alternates}
    <video:video>
      <video:thumbnail_loc>${xml(video.thumbnailUrl)}</video:thumbnail_loc>
      <video:title>${xml(video.title.slice(0, 100))}</video:title>
      <video:description>${xml(description)}</video:description>
      <video:content_loc>${xml(video.url)}</video:content_loc>
      <video:player_loc>${xml(`${siteOrigin()}${videoEmbedPath(video)}`)}</video:player_loc>${duration}
      <video:publication_date>${new Date(video.createdAt).toISOString()}</video:publication_date>
      <video:view_count>${video.viewCount}</video:view_count>
      <video:family_friendly>yes</video:family_friendly>
    </video:video>
  </url>
`;
      }
    }
  } catch (err: unknown) {
    // Trả sitemap rỗng thay vì lỗi 500 để Search Console không đánh dấu sitemap hỏng
    console.error('[video-sitemap] lỗi:', err instanceof Error ? err.message : err);
  }

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:video="http://www.google.com/schemas/sitemap-video/1.1"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries}</urlset>
`;
  return new Response(body, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
