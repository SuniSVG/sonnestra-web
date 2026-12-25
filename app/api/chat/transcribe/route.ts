import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth/session';
import { ARTES_LIMITS } from '@/lib/artes-chat/limits';
import { jsonError } from '@/lib/artes-chat/http';
import { allowVoice } from '@/lib/artes-chat/rate-limit';
import { claimUsage, releaseUsage } from '@/lib/artes-chat/billing';
import { ArtesError } from '@/lib/artes-chat/errors';
import { parseAudioType, voiceLang } from '@/lib/artes-chat/voice';
import { ARTES_CHAT } from '@/config/artes-chat';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Thời gian chờ tối đa cho VPS nhận dạng một đoạn (model tiny, đoạn ≤ 60 giây). */
const TRANSCRIBE_TIMEOUT_MS = 60_000;

/**
 * POST /api/chat/transcribe?lang=vi|en
 *   Body: bytes ghi âm (Content-Type audio/*). Chuyển tiếp sang VPS (Whisper tiny), trả { text }.
 *   Không lưu âm thanh: VPS xóa file tạm ngay sau khi nhận dạng.
 */
export async function POST(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) return jsonError('unauthorized');
  let claimId: string | null;
  try {
    claimId = await claimUsage(user, 'voice');
  } catch (err) {
    return jsonError(err instanceof ArtesError ? err.code : 'internal');
  }
  const res = await transcribe(req, user.id);
  if (!res.ok) await releaseUsage(claimId);
  return res;
}

async function transcribe(req: NextRequest, userId: string) {
  if (!allowVoice(userId)) return jsonError('rate_limited');

  const type = parseAudioType(req.headers.get('content-type'));
  if (!type) return jsonError('bad_request');

  const declared = Number(req.headers.get('content-length') || 0);
  if (declared > ARTES_LIMITS.maxVoiceBytes) return jsonError('voice_too_large');

  const buf = Buffer.from(await req.arrayBuffer());
  if (buf.length === 0) return jsonError('bad_request');
  if (buf.length > ARTES_LIMITS.maxVoiceBytes) return jsonError('voice_too_large');

  if (!ARTES_CHAT.transcribeUrl || ARTES_CHAT.workerSecret.length < 32) return jsonError('not_configured');

  const url = `${ARTES_CHAT.transcribeUrl}?lang=${voiceLang(new URL(req.url).searchParams.get('lang'))}`;
  let upstream: Response;
  try {
    upstream = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': type, 'x-artes-secret': ARTES_CHAT.workerSecret },
      body: buf,
      signal: AbortSignal.timeout(TRANSCRIBE_TIMEOUT_MS),
    });
  } catch (err) {
    console.error('[transcribe] không kết nối được VPS:', err instanceof Error ? err.message : err);
    return jsonError('upstream_unavailable');
  }

  if (!upstream.ok) {
    const snippet = (await upstream.text().catch(() => '')).slice(0, 300);
    console.error(`[transcribe] VPS trả ${upstream.status} từ ${ARTES_CHAT.transcribeUrl}:`, snippet);
  }

  if (upstream.status === 401) return jsonError('not_configured'); // khóa bí mật không khớp
  if (upstream.status === 413) return jsonError('voice_too_large');
  if (upstream.status === 400 || upstream.status === 422) return jsonError('bad_request');
  if (!upstream.ok) return jsonError('upstream_unavailable');

  const body = (await upstream.json().catch(() => null)) as { text?: unknown } | null;
  if (!body || typeof body.text !== 'string') return jsonError('upstream_schema');
  return NextResponse.json({ text: body.text.slice(0, ARTES_LIMITS.maxMessageChars) });
}
