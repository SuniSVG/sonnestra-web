import { NextRequest } from 'next/server';
import crypto from 'crypto';
import { requireApiKey } from '@/lib/api-v1/auth';
import { apiError, apiOk } from '@/lib/api-v1/respond';
import {
  REFERENCE_UPLOAD_MAX_BYTES,
  extForReferenceMime,
  sniffReferenceImage,
} from '@/lib/api-v1/reference-image';
import { checkRateLimit } from '@/lib/rate-limit';
import { getSupabaseAdmin } from '@/lib/supabase/server';
import { REFERENCE_BUCKET } from '@/lib/validations/api';

/**
 * POST /api/v1/uploads/reference
 * Body: chính byte của ảnh (image/png, image/jpeg hoặc image/webp), tối đa 4 MB.
 * Trả 201 { data: { path, mime, size } }. Dùng path này trong referenceImages khi tạo job.
 * Client không gọi Supabase trực tiếp: server tự lưu vào bucket trong thư mục của chủ khóa.
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await requireApiKey(req);
    if ('response' in auth) return auth.response;
    const userId = auth.ctx.userId;

    const rate = checkRateLimit(`apiv1-upload:${userId}`, 20, 60 * 1000);
    if (!rate.success) {
      const retry = String(Math.ceil(rate.resetInMs / 1000));
      return apiError(429, 'RATE_LIMIT_EXCEEDED', `Uploading images too quickly. Try again in ${retry} seconds.`, { 'Retry-After': retry });
    }

    const declared = Number(req.headers.get('content-length') ?? '0');
    if (declared > REFERENCE_UPLOAD_MAX_BYTES) {
      return apiError(413, 'TOO_LARGE', 'Image exceeds 4 MB. Compress the image before uploading.');
    }

    const bytes = new Uint8Array(await req.arrayBuffer());
    if (bytes.length === 0) return apiError(400, 'INVALID_INPUT', 'No image data received.');
    if (bytes.length > REFERENCE_UPLOAD_MAX_BYTES) {
      return apiError(413, 'TOO_LARGE', 'Image exceeds 4 MB. Compress the image before uploading.');
    }

    const mime = sniffReferenceImage(bytes);
    if (!mime) return apiError(400, 'INVALID_INPUT', 'The file is not a valid PNG, JPEG or WebP image.');

    // Tên do server sinh, luôn nằm trong thư mục của chủ khóa (cùng quy ước với worker)
    const path = `${userId}/${crypto.randomUUID()}.${extForReferenceMime(mime)}`;
    const { error } = await getSupabaseAdmin()
      .storage.from(REFERENCE_BUCKET)
      .upload(path, Buffer.from(bytes), { contentType: mime, upsert: false });
    if (error) {
      console.error('[api/v1/uploads/reference] lỗi lưu ảnh:', error.message);
      return apiError(500, 'INTERNAL', 'Could not save the image. Please try again.');
    }

    return apiOk({ path, mime, size: bytes.length }, 201);
  } catch (err) {
    console.error('[api/v1/uploads/reference] lỗi:', err);
    return apiError(500, 'INTERNAL', 'Could not upload the image.');
  }
}
