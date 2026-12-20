import { NextRequest, NextResponse } from 'next/server';
import { requireServerUser, getSupabaseAdmin } from '@/lib/supabase/server';
import { getTokenBreakdown, getRecentTokenLedger } from '@/lib/db';
import { profilePatchSchema, resolveSettings, sanitizeSettings } from '@/lib/validations/profile';
import { checkRateLimit } from '@/lib/rate-limit';

/** Số tác vụ gần đây hiển thị trên trang Hồ sơ. */
const RECENT_JOBS_LIMIT = 5;

/** Số dư, hồ sơ và cài đặt là dữ liệu riêng tư của từng người: không cho cache trung gian lưu lại. */
const PRIVATE_HEADERS = { 'Cache-Control': 'private, no-store' };

type AdminClient = ReturnType<typeof getSupabaseAdmin>;

/**
 * Tài khoản tạo trước khi có trigger handle_new_user sẽ không có dòng trong profiles.
 * Chỉ tạo dòng khi thực sự thiếu, không ghi vào DB ở mỗi lần đọc.
 */
async function ensureProfile(admin: AdminClient, userId: string, email: string) {
  const { error } = await admin
    .from('profiles')
    .upsert({ id: userId, email }, { onConflict: 'id', ignoreDuplicates: true });
  if (error) console.error('[api/profile] ensureProfile:', error.message);
}

async function loadProfile(admin: AdminClient, userId: string) {
  const { data, error } = await admin
    .from('profiles')
    .select('id, email, role, display_name, settings, created_at')
    .eq('id', userId)
    .maybeSingle();
  if (error) console.error('[api/profile] loadProfile:', error.message);
  return data;
}

/** Đếm tác vụ bằng count phía DB, không kéo từng dòng về máy chủ. */
function countJobs(admin: AdminClient, userId: string, statuses?: string[]) {
  const base = admin.from('jobs').select('id', { count: 'exact', head: true }).eq('user_id', userId);
  return statuses ? base.in('status', statuses) : base;
}

async function loadJobStats(admin: AdminClient, userId: string) {
  const [total, done, active, failed] = await Promise.all([
    countJobs(admin, userId),
    countJobs(admin, userId, ['done']),
    countJobs(admin, userId, ['queued', 'running']),
    countJobs(admin, userId, ['failed']),
  ]);
  for (const result of [total, done, active, failed]) {
    if (result.error) console.error('[api/profile GET] count:', result.error.message);
  }
  return {
    total: total.count ?? 0,
    done: done.count ?? 0,
    active: active.count ?? 0,
    failed: failed.count ?? 0,
  };
}

/**
 * Hồ sơ, thống kê, tác vụ gần đây, số dư và cài đặt của người đang đăng nhập.
 * Dùng `?scope=settings` để chỉ lấy cài đặt (trang Cài đặt không cần phần còn lại).
 */
export async function GET(req: NextRequest) {
  try {
    const auth = await requireServerUser(req);
    if ('response' in auth) return auth.response;
    const { user } = auth;
    const admin = getSupabaseAdmin();

    let profile = await loadProfile(admin, user.id);
    if (!profile) {
      await ensureProfile(admin, user.id, user.email);
      profile = await loadProfile(admin, user.id);
    }

    if (!profile) {
      return NextResponse.json(
        { error: { code: 'PROFILE_NOT_FOUND', message: 'Không tìm thấy hồ sơ. Vui lòng đăng xuất rồi đăng nhập lại.' } },
        { status: 404, headers: PRIVATE_HEADERS }
      );
    }

    if (req.nextUrl.searchParams.get('scope') === 'settings') {
      return NextResponse.json(
        { settings: sanitizeSettings(profile.settings) },
        { headers: PRIVATE_HEADERS }
      );
    }

    // Các truy vấn độc lập chạy song song thay vì nối tiếp nhau.
    const [stats, recentResult, breakdown, ledger] = await Promise.all([
      loadJobStats(admin, user.id),
      admin
        .from('jobs')
        .select('id, prompt, status, credit_cost, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(RECENT_JOBS_LIMIT),
      getTokenBreakdown(user.id),
      getRecentTokenLedger(user.id, 12),
    ]);

    if (recentResult.error) console.error('[api/profile GET] recent jobs:', recentResult.error.message);

    const recent = (recentResult.data ?? []).map((row) => ({
      id: row.id as string,
      // Chỉ trả về một đoạn câu lệnh ngắn, không gửi toàn bộ nội dung
      prompt: String(row.prompt ?? '').slice(0, 140),
      status: row.status as string,
      credit_cost: Number(row.credit_cost ?? 0),
      created_at: row.created_at as string,
    }));

    return NextResponse.json(
      {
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
      },
      { headers: PRIVATE_HEADERS }
    );
  } catch (err: unknown) {
    console.error('[api/profile GET]', err);
    return NextResponse.json(
      { error: { code: 'PROFILE_FETCH_FAILED', message: 'Không tải được hồ sơ. Vui lòng thử lại.' } },
      { status: 500, headers: PRIVATE_HEADERS }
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
        { status: 429, headers: PRIVATE_HEADERS }
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: 'Dữ liệu gửi lên không đúng định dạng.' } },
        { status: 400, headers: PRIVATE_HEADERS }
      );
    }

    const parsed = profilePatchSchema.safeParse(body);
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message || 'Dữ liệu không hợp lệ.';
      return NextResponse.json({ error: { code: 'INVALID_INPUT', message } }, { status: 400, headers: PRIVATE_HEADERS });
    }

    const admin = getSupabaseAdmin();
    const update: Record<string, unknown> = { updated_at: new Date().toISOString() };

    if (parsed.data.display_name !== undefined) {
      update.display_name = parsed.data.display_name;
    }

    if (parsed.data.settings) {
      const current = await loadProfile(admin, user.id);
      update.settings = {
        ...sanitizeSettings(current?.settings),
        ...parsed.data.settings,
      };
    }

    const write = () =>
      admin
        .from('profiles')
        .update(update)
        .eq('id', user.id)
        .select('display_name, settings')
        .maybeSingle();

    let { data, error } = await write();
    if (!error && !data) {
      // Tài khoản cũ chưa có dòng hồ sơ: tạo rồi ghi lại một lần.
      await ensureProfile(admin, user.id, user.email);
      ({ data, error } = await write());
    }

    if (error || !data) {
      console.error('[api/profile PATCH]', error?.message);
      return NextResponse.json(
        { error: { code: 'PROFILE_UPDATE_FAILED', message: 'Không lưu được thay đổi. Vui lòng thử lại.' } },
        { status: 500, headers: PRIVATE_HEADERS }
      );
    }

    return NextResponse.json(
      {
        success: true,
        display_name: data.display_name ?? null,
        settings: sanitizeSettings(data.settings),
      },
      { headers: PRIVATE_HEADERS }
    );
  } catch (err: unknown) {
    console.error('[api/profile PATCH]', err);
    return NextResponse.json(
      { error: { code: 'PROFILE_UPDATE_FAILED', message: 'Không lưu được thay đổi. Vui lòng thử lại.' } },
      { status: 500, headers: PRIVATE_HEADERS }
    );
  }
}
