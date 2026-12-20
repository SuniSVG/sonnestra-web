import { NextRequest, NextResponse } from 'next/server';
import { requireServerAdmin, getSupabaseAdmin } from '@/lib/supabase/server';

/** Các job lookbook đang chờ hoặc đang dựng phim. Dùng để admin chọn job mà không cần nhập mã. Chỉ admin. */
export async function GET(req: NextRequest) {
  const auth = await requireServerAdmin(req);
  if ('response' in auth) return auth.response;

  const { data, error } = await getSupabaseAdmin()
    .from('jobs')
    .select('id, created_at, options')
    .filter('options->film->>status', 'in', '(queued,running)')
    .not('options->lookbook', 'is', null)
    .order('created_at', { ascending: false })
    .limit(20);
  if (error) {
    console.error('[admin/films/pending] đọc lỗi:', error.message);
    return NextResponse.json({ error: { code: 'READ_FAILED', message: 'Không đọc được danh sách job.' } }, { status: 500 });
  }

  const jobs = (data ?? []).map((j) => {
    const options = (j.options ?? {}) as { film?: { status?: string } };
    return { id: j.id as string, createdAt: j.created_at as string, status: options.film?.status ?? '' };
  });
  return NextResponse.json({ jobs });
}
