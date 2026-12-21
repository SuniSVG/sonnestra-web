import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth/session';
import { jsonError } from '@/lib/artes-chat/http';
import { allowChat } from '@/lib/artes-chat/rate-limit';
import { ArtesError } from '@/lib/artes-chat/errors';
import { DOCUMENT_MAX_BYTES, isAllowedDocument } from '@/lib/artes-chat/documents';
import { forwardDocument } from '@/lib/artes-chat/uploads';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/chat/upload
 *   Body: nội dung tệp. Header: X-File-Name (đã encodeURIComponent), X-File-Mime.
 *   Trả về { attachment: { id, name, size, mime } }. Tệp được chuyển sang VPS để lưu.
 */
export async function POST(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) return jsonError('unauthorized');
  if (!allowChat(user.id)) return jsonError('rate_limited');

  const declared = Number(req.headers.get('content-length') ?? 0);
  if (declared > DOCUMENT_MAX_BYTES) return jsonError('bad_request');

  let name: string;
  try {
    name = decodeURIComponent(req.headers.get('x-file-name') ?? '').trim();
  } catch {
    return jsonError('bad_request');
  }
  if (!name || name.length > 200 || !isAllowedDocument(name)) return jsonError('bad_request');
  const mime = (req.headers.get('x-file-mime') ?? 'application/octet-stream').slice(0, 120);

  const bytes = Buffer.from(await req.arrayBuffer());
  if (bytes.length === 0 || bytes.length > DOCUMENT_MAX_BYTES) return jsonError('bad_request');

  try {
    const attachment = await forwardDocument(user.id, name, mime, bytes);
    return NextResponse.json({ attachment });
  } catch (err) {
    if (err instanceof ArtesError && err.httpStatus === 413) return jsonError('bad_request');
    return jsonError('upstream_unavailable');
  }
}
