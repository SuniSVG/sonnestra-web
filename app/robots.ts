import { MetadataRoute } from 'next';
import { env } from '@/lib/env';

/** Khu vực riêng tư: giữ nguyên cho cả ba ngôn ngữ (không tiền tố, /en và /zh). */
const PRIVATE_PATHS = [
  '/admin',
  '/api/',
  '/checkout',
  '/jobs/',
  '/profile',
  '/settings',
  '/dashboard',
  '/create',
  '/image',
  '/script',
  '/auth/',
  '/_sb/',
];

export default function robots(): MetadataRoute.Robots {
  const base = env.APP_URL.replace(/\/$/, '');
  const disallow = PRIVATE_PATHS.flatMap((p) => [p, `/en${p}`, `/zh${p}`]);
  return {
    rules: [{ userAgent: '*', allow: '/', disallow }],
    sitemap: [`${base}/sitemap.xml`, `${base}/video-sitemap.xml`],
    host: base,
  };
}
