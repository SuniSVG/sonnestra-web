import { NextRequest, NextResponse } from 'next/server';
import { getUserJobs, getUserCreditBalance } from '@/lib/db';
import { requireServerUser } from '@/lib/supabase/server';
import { createJobForUser } from '@/lib/jobs/create-job';

export async function POST(req: NextRequest) {
  try {
    // Xác thực phiên người dùng từ Supabase Server Session (không tin header client)
    const authResult = await requireServerUser(req);
    if ('response' in authResult) {
      return authResult.response;
    }
    const { user } = authResult;

    const body = await req.json();
    const result = await createJobForUser(user.id, body);
    return NextResponse.json(result.body, { status: result.status });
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

    const jobs = await getUserJobs(user.id);
    const balance = await getUserCreditBalance(user.id);

    return NextResponse.json({
      success: true,
      balance,
      jobs,
    });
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
