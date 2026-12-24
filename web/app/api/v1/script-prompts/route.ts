import { NextRequest } from 'next/server';
import { requireApiKey } from '@/lib/api-v1/auth';
import { apiError, apiOk } from '@/lib/api-v1/respond';
import { getSupabaseAdmin } from '@/lib/supabase/server';

/** GET /api/v1/script-prompts: prompt kịch bản đang bật (khóa pkey, phiên bản, nội dung). */
export async function GET(req: NextRequest) {
  try {
    const auth = await requireApiKey(req);
    if ('response' in auth) return auth.response;
    const { data, error } = await getSupabaseAdmin()
      .from('script_prompts')
      .select('pkey, version, body')
      .eq('active', true)
      .limit(50);
    if (error) throw error;
    return apiOk({ rows: data ?? [] });
  } catch (err) {
    console.error('[api/v1/script-prompts GET] lỗi:', err);
    return apiError(500, 'INTERNAL', 'Could not load the script prompt.');
  }
}
