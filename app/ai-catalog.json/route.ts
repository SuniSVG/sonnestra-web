import { buildAiCatalog } from '@/lib/seo/agent-discovery';
import { siteOrigin } from '@/lib/seo/site';

export const dynamic = 'force-static';

/** Được phục vụ tại /.well-known/ai-catalog.json qua rewrite trong next.config.ts. */
export function GET() {
  return new Response(JSON.stringify(buildAiCatalog(siteOrigin()), null, 2), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': '*',
      'cache-control': 'public, max-age=3600',
    },
  });
}
