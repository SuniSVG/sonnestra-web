import { NextRequest, NextResponse } from 'next/server';
import { cancelQueuedJob } from '@/lib/db';
import { requireServerUser } from '@/lib/supabase/server';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await requireServerUser(req);
    if ('response' in authResult) {
      return authResult.response;
    }
    const { user } = authResult;

    const { id } = await params;
    const result = await cancelQueuedJob(id, user.id);

    return NextResponse.json({
      success: true,
      message: 'Đã hủy tác vụ trong hàng đợi và hoàn lại credit thành công',
      newBalance: result.newBalance,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Không thể hủy tác vụ';
    const status = message === 'FORBIDDEN' ? 403 : message === 'CANNOT_CANCEL_ACTIVE_JOB' ? 400 : 500;

    return NextResponse.json(
      { error: { code: 'CANCEL_FAILED', message } },
      { status }
    );
  }
}
