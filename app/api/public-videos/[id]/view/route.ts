import { NextRequest, NextResponse } from 'next/server';
import { getServerAuthUser } from '@/lib/supabase/server';
import { recordView, videoIsPublished } from '@/lib/public-videos/db';
import { uuidSchema, viewBodySchema } from '@/lib/public-videos/contract';
import { clientIp, visitorKeyFor, VIEW_DEDUPE_WINDOW_HOURS } from '@/lib/public-videos/dedupe';
import { env } from '@/lib/env';
import { checkRateLimit } from '@/lib/rate-limit';

const VIEW_LIMIT = 120;
const VIEW_WINDOW_MS = 60_000;

type Ctx = { params: Promise<{ id: string }> };

/**
 * Ghi nhận xem một video. Body: { progress: 0..1 }.
 * Gọi khi bắt đầu xem (0), khi xem tiếp (tiến độ tăng) và khi xem hết (1).
 * Không cần đăng nhập, nhưng chỉ người đăng nhập mới có lịch sử cá nhân hóa.
 * Khử trùng lặp: mỗi người (hoặc khách theo IP + trình duyệt) chỉ được tính một lượt cho mỗi video
 * trong ${VIEW_DEDUPE_WINDOW_HOURS} giờ. Lượt lặp chỉ cập nhật tiến độ xem.
 */
export async function POST(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: { code: 'INVALID_ID', message: 'Mã video không hợp lệ' } }, { status: 400 });
  }

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: { code: 'INVALID_JSON', message: 'Dữ liệu gửi lên không hợp lệ' } }, { status: 400 });
  }
  const parsed = viewBodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: 'INVALID_INPUT', message: 'Tiến độ xem không hợp lệ' } }, { status: 400 });
  }

  const viewer = await getServerAuthUser(req);
  const ip = clientIp(req.headers);
  // Khóa ẩn danh cho khách: không lưu IP thô, chỉ lưu HMAC của IP + trình duyệt
  const visitorKey = viewer ? null : visitorKeyFor(ip, req.headers.get('user-agent') ?? '', env.SUPABASE_SECRET_KEY);
  // Giới hạn tần suất vẫn theo người dùng hoặc IP, để một máy không đẩy yêu cầu vô hạn
  const key = viewer ? `pv-view:u:${viewer.id}` : `pv-view:ip:${ip}`;
  const limit = checkRateLimit(key, VIEW_LIMIT, VIEW_WINDOW_MS);
  if (!limit.success) {
    return NextResponse.json({ error: { code: 'RATE_LIMITED', message: 'Quá nhiều yêu cầu, thử lại sau ít phút' } }, { status: 429 });
  }

  try {
    if (!(await videoIsPublished(id))) {
      return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'Không tìm thấy video' } }, { status: 404 });
    }
    const result = await recordView(id, { userId: viewer?.id ?? null, visitorKey }, parsed.data.progress);
    return NextResponse.json({ success: true, counted: result.counted });
  } catch (error: unknown) {
    console.error('[api/public-videos view POST]', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: { code: 'VIEW_FAILED', message: 'Không ghi được lượt xem' } }, { status: 500 });
  }
}
