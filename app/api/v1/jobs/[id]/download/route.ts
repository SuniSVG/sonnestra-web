import { NextRequest, NextResponse } from 'next/server';
import { getJobById } from '@/lib/db';
import { generateMediaUrl } from '@/lib/storage';
import { requireApiKey } from '@/lib/api-v1/auth';
import { apiError } from '@/lib/api-v1/respond';

/** GET /api/v1/jobs/{id}/download: 302 tới link media có chữ ký (hết hạn 10 phút). */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireApiKey(req);
    if ('response' in auth) return auth.response;

    const { id } = await params;
    const job = await getJobById(id);
    if (!job || job.user_id !== auth.ctx.userId) {
      return apiError(404, 'NOT_FOUND', 'Job not found.');
    }
    if (job.status !== 'done' || !job.output_key) {
      return apiError(409, 'NOT_READY', 'File is not ready yet.');
    }
    return NextResponse.redirect(generateMediaUrl(job.output_key), 302);
  } catch (err) {
    console.error('[api/v1/jobs/:id/download] lỗi:', err);
    return apiError(500, 'INTERNAL', 'Could not create the download link.');
  }
}
