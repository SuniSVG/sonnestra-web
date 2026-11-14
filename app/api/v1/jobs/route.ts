import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireApiKey } from '@/lib/api-v1/auth';
import { JOB_LIST_DEFAULT, JOB_LIST_MAX, listJobsForApi } from '@/lib/api-v1/jobs';
import { presentJob } from '@/lib/api-v1/present';
import { apiError, apiOk } from '@/lib/api-v1/respond';
import { createJobForUser } from '@/lib/jobs/create-job';
import { getJobById } from '@/lib/db';

const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(JOB_LIST_MAX).default(JOB_LIST_DEFAULT),
  status: z.enum(['queued', 'running', 'done', 'failed', 'cancelled', 'refunded']).optional(),
});

/** GET /api/v1/jobs?limit=20&status=done: danh sách tác vụ, mới nhất trước. */
export async function GET(req: NextRequest) {
  try {
    const auth = await requireApiKey(req);
    if ('response' in auth) return auth.response;

    const params = Object.fromEntries(req.nextUrl.searchParams.entries());
    const parsed = listQuerySchema.safeParse(params);
    if (!parsed.success) {
      return apiError(400, 'INVALID_INPUT', parsed.error.issues[0]?.message ?? 'Tham số không hợp lệ');
    }

    const jobs = await listJobsForApi(auth.ctx.userId, parsed.data);
    return apiOk({ jobs: jobs.map(presentJob), limit: parsed.data.limit });
  } catch (err) {
    console.error('[api/v1/jobs GET] lỗi:', err);
    return apiError(500, 'INTERNAL', 'Không tải được danh sách tác vụ.');
  }
}

/**
 * POST /api/v1/jobs: tạo tác vụ mới. Body giống POST /api/jobs (xem docs/API-V1.md).
 * Trả 201 kèm job, creditCost, newBalance. Lỗi nghiệp vụ trả đúng mã của luồng dùng chung.
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await requireApiKey(req);
    if ('response' in auth) return auth.response;

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return apiError(400, 'INVALID_JSON', 'Body phải là JSON hợp lệ.');
    }

    const result = await createJobForUser(auth.ctx.userId, body);
    const b = result.body as Record<string, unknown>;

    if (result.status >= 400) {
      const e = (b.error ?? {}) as { code?: string; message?: string };
      return apiError(result.status, e.code ?? 'JOB_CREATION_FAILED', e.message ?? 'Không tạo được tác vụ.');
    }

    const job = b.job as Parameters<typeof presentJob>[0];
    // Đọc lại để trả trạng thái mới nhất (job có thể đã được worker nhận ngay)
    const fresh = (await getJobById(job.id)) ?? job;
    return apiOk(
      { job: presentJob(fresh), credit_cost: b.creditCost, credit_balance: b.newBalance },
      201
    );
  } catch (err) {
    console.error('[api/v1/jobs POST] lỗi:', err);
    return apiError(500, 'INTERNAL', 'Không tạo được tác vụ.');
  }
}
