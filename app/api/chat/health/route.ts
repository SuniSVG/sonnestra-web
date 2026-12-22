import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth/session';
import { isAdminEmail } from '@/lib/env';
import { ARTES_CHAT } from '@/config/artes-chat';
import { diagnoseGradio } from '@/lib/artes-chat/gradio';
import { configWarnings } from '@/lib/artes-chat/diagnose';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function hostOf(url: string): string {
  // Space ID (owner/space) không phải URL: hiển thị nguyên giá trị.
  if (!/^https?:\/\//i.test(url)) return url;
  try {
    return new URL(url).host;
  } catch {
    return '(URL không hợp lệ)';
  }
}

/**
 * GET /api/chat/health: chỉ admin.
 * Kiểm tra cấu hình (không trả về khóa bí mật) và kết nối Gradio theo từng bước.
 * Không gọi model nên không tốn lượt trả lời.
 */
export async function GET(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ error: { code: 'unauthorized', message: 'Bạn cần đăng nhập.' } }, { status: 401 });
  }
  if (!isAdminEmail(user.email)) {
    // Không phải admin: trả 200 với cờ hidden để trình duyệt không ghi lỗi 403 đỏ trong console.
    // Không lộ thêm thông tin nào về cấu hình.
    return NextResponse.json({ hidden: true }, { headers: { 'Cache-Control': 'no-store' } });
  }

  const snapshot = {
    gradioUrl: ARTES_CHAT.gradioUrl,
    usingDefaultGradioUrl: !process.env.ARTES_GRADIO_URL,
    workerUrlSet: !!ARTES_CHAT.workerUrl,
    workerSecretLength: ARTES_CHAT.workerSecret.length,
    onNetlify: process.env.NETLIFY === 'true',
  };

  const gradio = await diagnoseGradio();

  return NextResponse.json(
    {
      ok: gradio.ok && configWarnings(snapshot).length === 0,
      gradio,
      config: {
        gradioHost: hostOf(ARTES_CHAT.gradioUrl),
        apiName: ARTES_CHAT.apiName || '(tự chọn)',
        historyFormat: ARTES_CHAT.historyFormat,
        worker: ARTES_CHAT.workerUrl ? 'netlify' : 'trong tiến trình (chỉ dev)',
        workerSecretOk: snapshot.workerSecretLength >= 32,
        trainEnabled: ARTES_CHAT.trainEnabled,
      },
      warnings: configWarnings(snapshot),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
