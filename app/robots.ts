import { MetadataRoute } from 'next';
import { env } from '@/lib/env';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin', '/api/', '/checkout', '/jobs/'],
      },
    ],
    sitemap: `${env.APP_URL}/sitemap.xml`,
  };
}
