import { NextRequest } from 'next/server';
import { requireApiKey } from '@/lib/api-v1/auth';
import { apiError, apiOk } from '@/lib/api-v1/respond';
import { VIENEU_VOICE_IDS } from '@/lib/vieneu/voice-ids';

/**
 * GET /api/v1/voices
 * Danh sách giọng VieNeu dùng được cho job kind "voice" (trường voice.voice).
 */
export async function GET(req: NextRequest) {
  try {
    const auth = await requireApiKey(req);
    if ('response' in auth) return auth.response;
    return apiOk({ voices: VIENEU_VOICE_IDS.map((id) => ({ id })) });
  } catch (err) {
    console.error('[api/v1/voices GET] lỗi:', err);
    return apiError(500, 'INTERNAL', 'Could not load voices.');
  }
}
