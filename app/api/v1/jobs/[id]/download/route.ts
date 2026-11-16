import { NextRequest, NextResponse } from 'next/server';
import { getJobById } from '@/lib/db';
import { generateMediaUrl } from '@/lib/storage';
import { requireApiKey } from '@/lib/api-v1/auth';
import { buildDownloadPayload, parseDownloadFormat } from '@/lib/api-v1/download';
import { apiError, apiOk } from '@/lib/api-v1/respond';

/**
 * GET /api/v1/jobs/{id}/download
 *  - Mặc định: 302 tới link media có chữ ký (hết hạn 10 phút). Dùng với curl -L.
 *  - ?format=json: trả link và thông tin file trong JSON. Dành cho client không theo được redirect
 *    (n8n, Make, Zapier, HTTP node tự viết...).
 * Job chữ (prompt, script) không có file: trả 409 NO_FILE, đọc result_text từ GET /api/v1/jobs/{id}.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireApiKey(req);
    if ('response' in auth) return auth.response;

    const format = parseDownloadFormat(req.nextUrl.searchParams.get('format'));
    if (!format) {
      return apiError(400, 'INVALID_INPUT', "Parameter format must be 'json' or 'redirect'.");
    }

    const { id } = await params;
    const job = await getJobById(id);
    if (!job || job.user_id !== auth.ctx.userId) {
      return apiError(404, 'NOT_FOUND', 'Job not found.');
    }
    if (job.kind === 'prompt' || job.kind === 'script') {
      return apiError(
        409,
        'NO_FILE',
        'This job produces text, not a file. Read result_text from GET /api/v1/jobs/{id}.'
      );
    }
    if (job.status !== 'done' || !job.output_key) {
      return apiError(409, 'NOT_READY', 'File is not ready yet.');
    }

    const now = Math.floor(Date.now() / 1000);
    let url: string;
    try {
      url = generateMediaUrl(job.output_key, now);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      // Thiếu cấu hình media trên web: báo rõ thay vì 500 chung chung. Chi tiết nằm trong log.
      if (msg.includes('MEDIA_BASE_URL') || msg.includes('STORAGE_SECRET')) {
        console.error('[api/v1/jobs/:id/download] media server chưa cấu hình:', msg);
        return apiError(
          503,
          'MEDIA_NOT_CONFIGURED',
          'The media server is not configured yet. Please try again later.'
        );
      }
      throw err;
    }

    if (format === 'json') {
      return apiOk(
        buildDownloadPayload({ jobId: job.id, outputKey: job.output_key, url, nowSeconds: now })
      );
    }
    return NextResponse.redirect(url, 302);
  } catch (err) {
    console.error('[api/v1/jobs/:id/download] lỗi:', err);
    return apiError(500, 'INTERNAL', 'Could not create the download link.');
  }
}
