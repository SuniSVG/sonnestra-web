import { NextRequest, NextResponse } from 'next/server';
import { requireServerAdmin, getSupabaseAdmin } from '@/lib/supabase/server';
import { filmTicketRequestSchema } from '@/lib/validations/admin-films';
import {
  FILM_UPLOAD_TICKET_TTL_SECONDS,
  signUploadTicket,
  type UploadTicketPayload,
} from '@/lib/film/upload-ticket';

/**
 * Cấp vé upload file phim cho admin. Trình duyệt dùng vé để gửi file thẳng lên VPS (không qua Netlify,
 * vì giới hạn kích thước body). Chỉ cấp cho job lookbook đang có yêu cầu dựng phim (queued|running).
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await requireServerAdmin(req);
    if ('response' in auth) return auth.response;

    const secret = process.env.N8N_WEBHOOK_SECRET;
    const base = process.env.INGEST_PUBLIC_URL?.replace(/\/+$/, '');
    if (!secret || secret.length < 32 || !base) {
      return NextResponse.json(
        { error: { code: 'MISCONFIGURED', message: 'Chưa cấu hình dịch vụ nhận file trên VPS.' } },
        { status: 500 }
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: { code: 'INVALID_INPUT', message: 'Dữ liệu không đúng định dạng.' } }, { status: 400 });
    }
    const parsed = filmTicketRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.' } },
        { status: 400 }
      );
    }
    const { jobId, nodeId, index, sha256, size } = parsed.data;

    const { data, error } = await getSupabaseAdmin()
      .from('jobs')
      .select('options')
      .eq('id', jobId)
      .maybeSingle();
    if (error) {
      console.error('[admin/films/ticket] không đọc được job:', error.message);
      return NextResponse.json({ error: { code: 'LOOKUP_FAILED', message: 'Không đọc được thông tin job.' } }, { status: 500 });
    }
    const options = (data?.options ?? {}) as { lookbook?: unknown; film?: { status?: string } };
    const requested =
      Boolean(data) && Boolean(options.lookbook) && ['queued', 'running'].includes(options.film?.status ?? '');
    if (!requested) {
      return NextResponse.json(
        { error: { code: 'FILM_NOT_REQUESTED', message: 'Job này chưa có yêu cầu dựng phim đang chờ hoặc đang chạy.' } },
        { status: 409 }
      );
    }

    const now = Math.floor(Date.now() / 1000);
    const payload: UploadTicketPayload = {
      v: 1,
      jobId,
      nodeId,
      index,
      sha256,
      size,
      iat: now,
      exp: now + FILM_UPLOAD_TICKET_TTL_SECONDS,
    };
    const ticket = signUploadTicket(secret, payload);

    return NextResponse.json({
      uploadUrl: `${base}/admin/films/${jobId}/${nodeId}/${index}`,
      ticket,
      expiresAt: new Date(payload.exp * 1000).toISOString(),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi cấp vé';
    console.error('[admin/films/ticket]', message);
    return NextResponse.json({ error: { code: 'TICKET_FAILED', message: 'Không chuẩn bị được việc tải file. Vui lòng thử lại.' } }, { status: 500 });
  }
}
