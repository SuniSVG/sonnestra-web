import { NextRequest, NextResponse } from 'next/server';
import { requireServerAdmin, getSupabaseAdmin } from '@/lib/supabase/server';
import { filmMetaSchema, filmListQuerySchema } from '@/lib/validations/admin-films';

/** Đọc tên và mô tả phim của job. Chỉ admin. */
export async function GET(req: NextRequest) {
  const auth = await requireServerAdmin(req);
  if ('response' in auth) return auth.response;

  const parsed = filmListQuerySchema.safeParse({ jobId: req.nextUrl.searchParams.get('jobId') ?? '' });
  if (!parsed.success) {
    return NextResponse.json({ error: { code: 'INVALID_INPUT', message: parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.' } }, { status: 400 });
  }

  const { data, error } = await getSupabaseAdmin()
    .from('film_meta')
    .select('title, description, updated_at')
    .eq('job_id', parsed.data.jobId)
    .maybeSingle();
  if (error) {
    console.error('[admin/films/meta] đọc lỗi:', error.message);
    return NextResponse.json({ error: { code: 'READ_FAILED', message: 'Không đọc được thông tin phim.' } }, { status: 500 });
  }
  return NextResponse.json({ meta: data ?? null });
}

/** Lưu (tạo mới hoặc ghi đè) tên và mô tả phim của job. Chỉ admin. */
export async function PUT(req: NextRequest) {
  const auth = await requireServerAdmin(req);
  if ('response' in auth) return auth.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: { code: 'INVALID_INPUT', message: 'Dữ liệu không đúng định dạng.' } }, { status: 400 });
  }
  const parsed = filmMetaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: 'INVALID_INPUT', message: parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.' } }, { status: 400 });
  }
  const { jobId, title, description } = parsed.data;

  const admin = getSupabaseAdmin();
  const { data: job, error: jobError } = await admin.from('jobs').select('id').eq('id', jobId).maybeSingle();
  if (jobError) {
    return NextResponse.json({ error: { code: 'LOOKUP_FAILED', message: 'Không đọc được thông tin job.' } }, { status: 500 });
  }
  if (!job) {
    return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'Không tìm thấy job.' } }, { status: 404 });
  }

  const { data, error } = await admin
    .from('film_meta')
    .upsert(
      { job_id: jobId, title, description, updated_at: new Date().toISOString() },
      { onConflict: 'job_id' }
    )
    .select('title, description, updated_at')
    .single();
  if (error) {
    console.error('[admin/films/meta] ghi lỗi:', error.message);
    return NextResponse.json({ error: { code: 'WRITE_FAILED', message: 'Không lưu được thông tin phim.' } }, { status: 500 });
  }
  return NextResponse.json({ meta: data });
}
