import { NextRequest, NextResponse } from 'next/server';
import { getJobById } from '@/lib/db';
import { generateMediaUrl } from '@/lib/storage';
import { requireApiKey } from '@/lib/api-v1/auth';
import { apiError } from '@/lib/api-v1/respond';

/**
 * GET /api/v1/jobs/{id}/download: 302 tới link media có chữ ký (hết hạn 10 phút).
 * ?variant=fast: bản tăng tốc x1.25 (chỉ có khi bật chế độ hành động). Mặc định: bản thường.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireApiKey(req);
    if ('response' in auth) return auth.response;

    const { id } = await params;
    const job = await getJobById(id);
    if (!job || job.user_id !== auth.ctx.userId) {
      return apiError(404, 'NOT_FOUND', 'Job not found.');
    }
    const variant = req.nextUrl.searchParams.get('variant');
    if (variant !== null && variant !== 'normal' && variant !== 'fast') {
      return apiError(400, 'INVALID_INPUT', "variant must be 'normal' or 'fast'.");
    }
    const fast = variant === 'fast';
    const key = fast ? job.fast_output_key : job.output_key;
    if (job.status !== 'done' || !key) {
      return apiError(
        409,
        'NOT_READY',
        fast ? 'The x1.25 version is not available for this job.' : 'File is not ready yet.'
      );
    }
    return NextResponse.redirect(generateMediaUrl(key), 302);
  } catch (err) {
    console.error('[api/v1/jobs/:id/download] lỗi:', err);
    return apiError(500, 'INTERNAL', 'Could not create the download link.');
  }
}
