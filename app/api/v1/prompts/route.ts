import { NextRequest } from 'next/server';
import { requireApiKey } from '@/lib/api-v1/auth';
import { apiError, apiOk } from '@/lib/api-v1/respond';
import { getSupabaseAdmin } from '@/lib/supabase/server';

/** GET /api/v1/prompts: thư viện prompt mẫu đang bật, theo thứ tự sort rồi tiêu đề. */
export async function GET(req: NextRequest) {
  try {
    const auth = await requireApiKey(req);
    if ('response' in auth) return auth.response;
    const { data, error } = await getSupabaseAdmin()
      .from('prompts')
      .select('id, title, category, body, sort')
      .eq('active', true)
      .order('sort', { ascending: true })
      .order('title', { ascending: true })
      .limit(500);
    if (error) throw error;
    return apiOk({ rows: data ?? [] });
  } catch (err) {
    console.error('[api/v1/prompts GET] lỗi:', err);
    return apiError(500, 'INTERNAL', 'Could not load the prompt library.');
  }
}
