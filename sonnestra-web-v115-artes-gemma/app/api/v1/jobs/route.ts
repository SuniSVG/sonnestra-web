import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireApiKey } from '@/lib/api-v1/auth';
import { JOB_LIST_DEFAULT, JOB_LIST_MAX, listJobsForApi } from '@/lib/api-v1/jobs';
import { presentJob } from '@/lib/api-v1/present';
import { apiError, apiOk } from '@/lib/api-v1/respond';
import { checkJobCreateRate, createJobForUser } from '@/lib/jobs/create-job';

const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(JOB_LIST_MAX).default(JOB_LIST_DEFAULT),
  status: z.enum(['queued', 'running', 'done', 'failed', 'cancelled', 'refunded']).optional(),
});

/**
 * GET /api/v1/jobs?limit=20&status=done
 * Danh sách tác vụ của chính khóa, mới nhất trước.
 */
export async function GET(req: NextRequest) {
  try {
    const auth = await requireApiKey(req);
    if ('response' in auth) return auth.response;

    const params = Object.fromEntries(req.nextUrl.searchParams.entries());
    const parsed = listQuerySchema.safeParse(params);
    if (!parsed.success) {
      const issue = parsed.error.issues[0]?.message ?? 'Invalid parameters';
      return apiError(400, 'INVALID_INPUT', issue);
    }

    const jobs = await listJobsForApi(auth.ctx.userId, parsed.data);
    return apiOk({ jobs: jobs.map(presentJob), limit: parsed.data.limit });
  } catch (err) {
    console.error('[api/v1/jobs GET] lỗi:', err);
    return apiError(500, 'INTERNAL', 'Could not load the job list.');
  }
}

/**
 * POST /api/v1/jobs
 * Tạo tác vụ mới. Body giống hệt POST /api/jobs (xem docs/API-V1.md).
 * Trả 201 kèm tác vụ đang xếp hàng; credit được trừ ngay, hoàn lại nếu hủy.
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await requireApiKey(req);
    if ('response' in auth) return auth.response;
    const userId = auth.ctx.userId;

    const rate = checkJobCreateRate(userId);
    if (!rate.success) {
      const retry = String(Math.ceil(rate.resetInMs / 1000));
      return apiError(
        429,
        'RATE_LIMIT_EXCEEDED',
        `You are creating jobs too quickly. Please wait ${retry} seconds.`,
        { 'Retry-After': retry }
      );
    }

    const body = await req.json().catch(() => undefined);
    if (body === undefined) {
      return apiError(400, 'INVALID_INPUT', 'Request body must be valid JSON.');
    }

    const outcome = await createJobForUser(userId, body);
    if (!outcome.ok) {
      // Lỗi nội bộ không lộ chi tiết kỹ thuật ra ngoài. Chi tiết nằm trong log máy chủ.
      if (outcome.code === 'JOB_CREATION_FAILED') {
        console.error('[api/v1/jobs POST] lỗi:', outcome.message);
        return apiError(500, 'INTERNAL', 'Could not create the job.');
      }
      return apiError(outcome.status, outcome.code, outcome.message);
    }

    return apiOk(
      {
        job: presentJob(outcome.job),
        credit_cost: outcome.creditCost,
        credit_balance: outcome.newBalance,
      },
      201
    );
  } catch (err) {
    console.error('[api/v1/jobs POST] lỗi:', err);
    return apiError(500, 'INTERNAL', 'Could not create the job.');
  }
}
