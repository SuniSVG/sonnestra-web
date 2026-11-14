import { buildLlmsTxt } from '@/lib/seo/agent-discovery';
import { siteOrigin } from '@/lib/seo/site';

export const dynamic = 'force-static';

export function GET() {
  return new Response(buildLlmsTxt(siteOrigin()), {
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'public, max-age=3600',
    },
  });
}
