import { NextRequest, NextResponse } from 'next/server';
import { getUserCreditBalance, getUserJobs } from '@/lib/db';
import { requireServerUser } from '@/lib/supabase/server';
import { checkJobCreateRate, createJobForUser } from '@/lib/jobs/create-job';

export async function POST(req: NextRequest) {
  try {
    // 1. Xác thực phiên người dùng từ Supabase Server Session (Không tin cậy header client)
    const authResult = await requireServerUser(req);
    if ('response' in authResult) {
      return authResult.response;
    }
    const { user } = authResult;

    // 2. Giới hạn tần suất: tối đa 5 tác vụ / phút / người dùng
    const rateCheck = checkJobCreateRate(user.id);
    if (!rateCheck.success) {
      return NextResponse.json(
        {
          error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: `Bạn đang tạo tác vụ quá nhanh. Vui lòng đợi ${Math.ceil(
              rateCheck.resetInMs / 1000
            )} giây.`,
          },
        },
        { status: 429 }
      );
    }

    // 3. Toàn bộ kiểm tra đầu vào, tính giá, trừ credit và tạo job nằm trong luồng dùng chung
    const body = await req.json();
    const outcome = await createJobForUser(user.id, body);

    if (!outcome.ok) {
      return NextResponse.json(
        { error: { code: outcome.code, message: outcome.message } },
        { status: outcome.status }
      );
    }

    return NextResponse.json({
      success: true,
      job: outcome.job,
      creditCost: outcome.creditCost,
      newBalance: outcome.newBalance,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Lỗi khi khởi tạo video';
    return NextResponse.json(
      { error: { code: 'JOB_CREATION_FAILED', message } },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    // Xác thực phiên người dùng từ Supabase Server Session
    const authResult = await requireServerUser(req);
    if ('response' in authResult) {
      return authResult.response;
    }
    const { user } = authResult;

    // Mặc định 50 job gần nhất, tối đa 100. Trang tự làm mới nhiều lần nên không được trả toàn bộ lịch sử.
    const requested = Number(req.nextUrl.searchParams.get('limit'));
    const limit = Number.isFinite(requested) && requested > 0 ? Math.min(Math.floor(requested), 100) : 50;

    const jobs = await getUserJobs(user.id, limit);
    const balance = await getUserCreditBalance(user.id);

    return NextResponse.json(
      { success: true, balance, jobs },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Lỗi khi tải danh sách tác vụ';
    // Ghi lỗi thật vào log máy chủ (Netlify > Functions) để tìm nguyên nhân; không trả chi tiết này cho trình duyệt
    console.error('[api/jobs GET] lỗi:', message);
    return NextResponse.json(
      { error: { code: 'FETCH_JOBS_FAILED', message: 'Không tải được danh sách tác vụ. Xem log máy chủ để biết chi tiết.' } },
      { status: 500 }
    );
  }
}
