import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase/server';
import { enforceIpLimit } from '@/lib/security/ip-rate-limit';
import { N8N_SIGNATURE_HEADER, N8N_TIMESTAMP_HEADER, verifyN8nSignature } from '@/lib/n8n';
import { filmCallbackSchema } from '@/lib/film/contract';

const MAX_BODY_BYTES = 64 * 1024;

/**
 * n8n gọi về sau khi dựng phim xong (hoặc lỗi). Chỉ chấp nhận yêu cầu có chữ ký HMAC hợp lệ.
 */
export async function POST(req: NextRequest) {
  const limited = await enforceIpLimit(req, 'webhook-n8n', 120, 60);
  if (limited) return limited;
  const secret = process.env.N8N_WEBHOOK_SECRET;
  if (!secret || secret.length < 32) {
    return NextResponse.json({ error: { code: 'MISCONFIGURED' } }, { status: 500 });
  }

  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: { code: 'TOO_LARGE' } }, { status: 413 });
  }

  const valid = verifyN8nSignature(
    raw,
    req.headers.get(N8N_TIMESTAMP_HEADER),
    req.headers.get(N8N_SIGNATURE_HEADER),
    secret
  );
  if (!valid) {
    return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });
  }

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: { code: 'BAD_JSON' } }, { status: 400 });
  }
  const parsed = filmCallbackSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: 'INVALID_PAYLOAD' } }, { status: 400 });
  }

  const { jobId, status, videos, error } = parsed.data;
  const admin = getSupabaseAdmin();

  if (status === 'failed') {
    // Phim lỗi: hoàn token đã trừ. refund_film không hoàn lần thứ hai nên callback gửi lại vẫn an toàn.
    const { data: job } = await admin.from('jobs').select('user_id').eq('id', jobId).maybeSingle();
    if (job) {
      const { error: refundError } = await admin.rpc('refund_film', { p_job_id: jobId, p_user_id: job.user_id });
      if (refundError) console.error('[webhooks/n8n] refund_film:', refundError.message);
    }
  }

  const { data, error: dbError } = await admin.rpc('patch_film_state', {
    p_job_id: jobId,
    p_patch: {
      status,
      error: error ?? null,
      videos,
      updatedAt: new Date().toISOString(),
    },
  });

  if (dbError) {
    console.error('[webhooks/n8n] patch_film_state:', dbError.message);
    return NextResponse.json({ error: { code: 'DB' } }, { status: 500 });
  }
  if (data === false) {
    return NextResponse.json({ error: { code: 'NOT_FOUND' } }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
