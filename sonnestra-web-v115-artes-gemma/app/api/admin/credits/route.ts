import { NextRequest, NextResponse } from 'next/server';
import { adjustCreditsSchema } from '@/lib/validations/api';
import { adjustUserCredits } from '@/lib/db';
import { requireServerAdmin } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    // Xác thực quyền Admin từ phiên Supabase & bảng profiles
    const authResult = await requireServerAdmin(req);
    if ('response' in authResult) {
      return authResult.response;
    }
    const { user: adminUser } = authResult;

    const body = await req.json();
    const parseResult = adjustCreditsSchema.safeParse(body);

    if (!parseResult.success) {
      const msg = parseResult.error.issues[0]?.message || 'Dữ liệu điều chỉnh không hợp lệ';
      return NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: msg } },
        { status: 400 }
      );
    }

    const { userId, delta, reason } = parseResult.data;
    const actor = `admin:${adminUser.email || adminUser.id}`;

    const result = await adjustUserCredits(userId, delta, reason, actor);

    return NextResponse.json({
      success: true,
      message: `Đã ${delta > 0 ? 'cộng' : 'trừ'} ${Math.abs(delta)} credit cho người dùng ${userId}`,
      newBalance: result.newBalance,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Lỗi điều chỉnh credit';
    return NextResponse.json(
      { error: { code: 'ADJUST_CREDITS_FAILED', message } },
      { status: 500 }
    );
  }
}
