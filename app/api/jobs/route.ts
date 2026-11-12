import { NextRequest, NextResponse } from 'next/server';
import { createJobSchema } from '@/lib/validations/api';
import { checkRateLimit } from '@/lib/rate-limit';
import { calculateVideoCreditCost } from '@/config/pricing';
import {
  debitAndCreateJob,
  getUserJobs,
  getUserCreditBalance,
} from '@/lib/db';
import { requireServerUser } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    // 1. Xác thực phiên người dùng từ Supabase Server Session (Không tin cậy header client)
    const authResult = await requireServerUser(req);
    if ('response' in authResult) {
      return authResult.response;
    }
    const { user } = authResult;

    // 2. Giới hạn tần suất: tối đa 5 tác vụ / phút / người dùng
    const rateCheck = checkRateLimit(`job:${user.id}`, 5, 60 * 1000);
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

    // 3. Kiểm tra dữ liệu đầu vào bằng Zod
    const body = await req.json();
    const parseResult = createJobSchema.safeParse(body);

    if (!parseResult.success) {
      const issue = parseResult.error.issues[0]?.message || 'Dữ liệu yêu cầu không hợp lệ';
      return NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: issue } },
        { status: 400 }
      );
    }

    const { prompt, duration, aspectRatio, resolution, style, pipeline, referenceImages } = parseResult.data;

    // 4. Tính toán chi phí credit chính xác theo số đoạn Wan 2.2
    const creditCost = calculateVideoCreditCost(duration, resolution);

    // 5. Kiểm tra số dư credit trước khi thực hiện
    const currentBalance = await getUserCreditBalance(user.id);
    if (currentBalance < creditCost) {
      return NextResponse.json(
        {
          error: {
            code: 'INSUFFICIENT_CREDITS',
            message: `Số dư credit của bạn không đủ (${currentBalance} / ${creditCost} credit cần). Vui lòng nạp thêm để tiếp tục.`,
          },
        },
        { status: 402 }
      );
    }

    // 6. Trừ credit và đưa job vào hàng đợi (status: queued) trong 1 transaction Postgres
    const { job, newBalance } = await debitAndCreateJob(
      user.id,
      prompt,
      {
        duration,
        aspectRatio,
        resolution,
        style,
        pipeline,
        referenceImages,
      },
      creditCost,
      'wan2.2'
    );

    return NextResponse.json({
      success: true,
      job,
      creditCost,
      newBalance,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Lỗi khi khởi tạo video';
    if (message.includes('MAX_CONCURRENT_EXCEEDED')) {
      return NextResponse.json(
        {
          error: {
            code: 'MAX_CONCURRENT_EXCEEDED',
            message: message.replace('MAX_CONCURRENT_EXCEEDED: ', ''),
          },
        },
        { status: 429 }
      );
    }
    if (message.includes('INSUFFICIENT_CREDITS')) {
      return NextResponse.json(
        {
          error: {
            code: 'INSUFFICIENT_CREDITS',
            message: 'Số dư credit không đủ để thực hiện tác vụ này. Vui lòng nạp thêm credit.',
          },
        },
        { status: 402 }
      );
    }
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
    return NextResponse.json(
      { error: { code: 'FETCH_JOBS_FAILED', message } },
      { status: 500 }
    );
  }
}
