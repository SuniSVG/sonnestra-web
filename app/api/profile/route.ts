import { NextRequest, NextResponse } from 'next/server';
import { requireServerUser, getSupabaseAdmin } from '@/lib/supabase/server';
import { getTokenBreakdown, getRecentTokenLedger } from '@/lib/db';
import { profilePatchSchema, resolveSettings, sanitizeSettings } from '@/lib/validations/profile';
import { checkRateLimit } from '@/lib/rate-limit';

/** Số tác vụ gần đây hiển thị trên trang Hồ sơ. */
const RECENT_JOBS_LIMIT = 5;

/**
 * Tài khoản tạo trước khi có trigger handle_new_user sẽ không có dòng trong profiles.
 * Tự tạo dòng còn thiếu thay vì trả 404.
 */
async function ensureProfile(userId: string, email: string) {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('profiles')
    .upsert({ id: userId, email }, { onConflict: 'id', ignoreDuplicates: true })
    .select('id')
    .maybeSingle();
  if (error) console.error('[api/profile] ensureProfile:', error.message);
  return data;
}

/** Hồ sơ, thống kê, tác vụ gần đây, số dư và cài đặt của người đang đăng nhập. */
export async function GET(req: NextRequest) {
  try {
    const auth = await requireServerUser(req);
    if ('response' in auth) return auth.response;
    const { user } = auth;
    const admin = getSupabaseAdmin();

    await ensureProfile(user.id, user.email);

    const { data: profile, error } = await admin
      .from('profiles')
      .select('id, email, role, display_name, settings, created_at')
      .eq('id', user.id)
      .single();

    if (error || !profile) {
      return NextResponse.json(
        { error: { code: 'PROFILE_NOT_FOUND', message: 'Không tìm thấy hồ sơ. Vui lòng đăng xuất rồi đăng nhập lại.' } },
        { status: 404 }
      );
    }

    const { data: jobRows, error: jobsError } = await admin
      .from('jobs')
      .select('status')
      .eq('user_id', user.id)
      .limit(5000);
    if (jobsError) console.error('[api/profile GET] jobs:', jobsError.message);

    const stats = { total: 0, done: 0, active: 0, failed: 0 };
    for (const row of jobRows ?? []) {
      stats.total += 1;
      if (row.status === 'done') stats.done += 1;
      else if (row.status === 'queued' || row.status === 'running') stats.active += 1;
      else if (row.status === 'failed') stats.failed += 1;
    }

    const { data: recentRows, error: recentError } = await admin
      .from('jobs')
      .select('id, prompt, status, credit_cost, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(RECENT_JOBS_LIMIT);
    if (recentError) console.error('[api/profile GET] recent jobs:', recentError.message);

    const recent = (recentRows ?? []).map((row) => ({
      id: row.id as string,
      // Chỉ trả về một đoạn câu lệnh ngắn, không gửi toàn bộ nội dung
      prompt: String(row.prompt ?? '').slice(0, 140),
      status: row.status as string,
      credit_cost: Number(row.credit_cost ?? 0),
      created_at: row.created_at as string,
    }));

    const [breakdown, ledger] = await Promise.all([
      getTokenBreakdown(user.id),
      getRecentTokenLedger(user.id, 12),
    ]);

    return NextResponse.json({
      profile: {
        id: profile.id,
        email: profile.email,
        role: profile.role,
        display_name: profile.display_name ?? null,
        created_at: profile.created_at,
      },
      settings: sanitizeSettings(profile.settings),
      resolvedSettings: resolveSettings(profile.settings),
      stats,
      recent,
      balance: breakdown.balance,
      breakdown,
      ledger,
    });
  } catch (err: unknown) {
    console.error('[api/profile GET]', err);
    return NextResponse.json(
      { error: { code: 'PROFILE_FETCH_FAILED', message: 'Không tải được hồ sơ. Vui lòng thử lại.' } },
      { status: 500 }
    );
  }
}

/** Cập nhật tên hiển thị và/hoặc cài đặt (gộp với cài đặt cũ, không ghi đè toàn bộ). */
export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireServerUser(req);
    if ('response' in auth) return auth.response;
    const { user } = auth;

    const rate = checkRateLimit(`profile:${user.id}`, 20, 60 * 1000);
    if (!rate.success) {
      return NextResponse.json(
        { error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Bạn cập nhật quá nhanh. Vui lòng thử lại sau ít phút.' } },
        { status: 429 }
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: 'Dữ liệu gửi lên không đúng định dạng.' } },
        { status: 400 }
      );
    }

    const parsed = profilePatchSchema.safeParse(body);
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message || 'Dữ liệu không hợp lệ.';
      return NextResponse.json({ error: { code: 'INVALID_INPUT', message } }, { status: 400 });
    }

    const admin = getSupabaseAdmin();
    await ensureProfile(user.id, user.email);
    const update: Record<string, unknown> = { updated_at: new Date().toISOString() };

    if (parsed.data.display_name !== undefined) {
      update.display_name = parsed.data.display_name;
    }

    if (parsed.data.settings) {
      const { data: current } = await admin
        .from('profiles')
        .select('settings')
        .eq('id', user.id)
        .single();
      update.settings = {
        ...sanitizeSettings(current?.settings),
        ...parsed.data.settings,
      };
    }

    const { data, error } = await admin
      .from('profiles')
      .update(update)
      .eq('id', user.id)
      .select('display_name, settings')
      .single();

    if (error || !data) {
      console.error('[api/profile PATCH]', error?.message);
      return NextResponse.json(
        { error: { code: 'PROFILE_UPDATE_FAILED', message: 'Không lưu được thay đổi. Vui lòng thử lại.' } },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      display_name: data.display_name ?? null,
      settings: sanitizeSettings(data.settings),
    });
  } catch (err: unknown) {
    console.error('[api/profile PATCH]', err);
    return NextResponse.json(
      { error: { code: 'PROFILE_UPDATE_FAILED', message: 'Không lưu được thay đổi. Vui lòng thử lại.' } },
      { status: 500 }
    );
  }
}
