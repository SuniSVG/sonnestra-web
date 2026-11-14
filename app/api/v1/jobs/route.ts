import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireApiKey } from '@/lib/api-v1/auth';
import { JOB_LIST_DEFAULT, JOB_LIST_MAX, listJobsForApi } from '@/lib/api-v1/jobs';
import { presentJob } from '@/lib/api-v1/present';
import { apiError, apiOk } from '@/lib/api-v1/respond';

const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(JOB_LIST_MAX).default(JOB_LIST_DEFAULT),
  status: z.enum(['queued', 'running', 'done', 'failed', 'cancelled', 'refunded']).optional(),
});

/**
 * GET /api/v1/jobs?limit=20&status=done
 * Chỉ đọc. Tạo job mới vẫn dùng luồng trên web (POST /api/jobs) cho đến khi
 * được tách thành hàm dùng chung.
 */
export async function GET(req: NextRequest) {
  try {
    const auth = await requireApiKey(req);
    if ('response' in auth) return auth.response;

    const params = Object.fromEntries(req.nextUrl.searchParams.entries());
    const parsed = listQuerySchema.safeParse(params);
    if (!parsed.success) {
      const issue = parsed.error.issues[0]?.message ?? 'Tham số không hợp lệ';
      return apiError(400, 'INVALID_INPUT', issue);
    }

    const jobs = await listJobsForApi(auth.ctx.userId, parsed.data);
    return apiOk({ jobs: jobs.map(presentJob), limit: parsed.data.limit });
  } catch (err) {
    console.error('[api/v1/jobs GET] lỗi:', err);
    return apiError(500, 'INTERNAL', 'Không tải được danh sách tác vụ.');
  }
}
