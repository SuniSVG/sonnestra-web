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

/** AI crawler/training bot: không được thu thập nội dung. */
const AI_CRAWLERS = [
  'GPTBot',
  'ChatGPT-User',
  'OAI-SearchBot',
  'ClaudeBot',
  'Claude-Web',
  'anthropic-ai',
  'Google-Extended',
  'Applebot-Extended',
  'CCBot',
  'Bytespider',
  'PerplexityBot',
  'Meta-ExternalAgent',
  'cohere-ai',
];

export default function robots(): MetadataRoute.Robots {
  const base = env.APP_URL.replace(/\/$/, '');
  const disallow = PRIVATE_PATHS.flatMap((p) => [p, `/en${p}`, `/zh${p}`]);
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow },
      { userAgent: AI_CRAWLERS, disallow: '/' },
    ],
    sitemap: [`${base}/sitemap.xml`, `${base}/video-sitemap.xml`],
    host: base,
  };
}
