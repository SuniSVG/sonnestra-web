import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { z } from 'zod';
import { requireServerAdmin } from '@/lib/supabase/server';
import {
  PUBLIC_UPLOAD_MAX_BYTES,
  FILM_UPLOAD_TICKET_TTL_SECONDS,
  signSourceUploadTicket,
  type SourceUploadTicketPayload,
} from '@/lib/film/upload-ticket';

const ticketSchema = z.object({
  sha256: z.string().regex(/^[0-9a-f]{64}$/, 'Checksum không hợp lệ.'),
  size: z.number().int().positive('File rỗng.').max(PUBLIC_UPLOAD_MAX_BYTES, 'File vượt quá 2 GB.'),
});

/**
 * Cấp vé tải video nguồn lên VPS để dịch. Chỉ admin. Không công khai: file nằm trong thư mục source của VPS.
 * Trả về inputKey (source/<uuid>.mp4) để tạo job video_translate.
 */
export async function POST(req: NextRequest) {
  const auth = await requireServerAdmin(req);
  if ('response' in auth) return auth.response;

  const secret = process.env.N8N_WEBHOOK_SECRET;
  const base = process.env.INGEST_PUBLIC_URL?.replace(/\/+$/, '');
  if (!secret || secret.length < 32 || !base) {
    return NextResponse.json({ error: { code: 'MISCONFIGURED', message: 'Chưa cấu hình dịch vụ nhận file trên VPS.' } }, { status: 500 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: { code: 'INVALID_INPUT', message: 'Dữ liệu không đúng định dạng.' } }, { status: 400 });
  }
  const parsed = ticketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: 'INVALID_INPUT', message: parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.' } }, { status: 400 });
  }

  const file = `${crypto.randomUUID()}.mp4`;
  const now = Math.floor(Date.now() / 1000);
  const payload: SourceUploadTicketPayload = {
    v: 1,
    kind: 'source',
    key: file,
    sha256: parsed.data.sha256,
    size: parsed.data.size,
    iat: now,
    exp: now + FILM_UPLOAD_TICKET_TTL_SECONDS,
  };
  return NextResponse.json({
    inputKey: `source/${file}`,
    uploadUrl: `${base}/admin/source/${file}`,
    ticket: signSourceUploadTicket(secret, payload),
    expiresAt: new Date(payload.exp * 1000).toISOString(),
  });
}
