import { getAdminClient } from '../../../../src/lib/server/supabaseAdmin';
import { hashIp, json } from '../../../../src/lib/server/http';

export const runtime = 'nodejs';

const SIGNED_URL_SECONDS = 300; // link tải chỉ sống 5 phút

// POST /api/orders/download  { code, email }
// Mỗi lần gọi = trừ một lượt tải (đếm trong SQL, chống vượt giới hạn khi bấm song song).
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { code?: unknown; email?: unknown } | null;
  if (!body || typeof body.code !== 'string' || typeof body.email !== 'string') {
    return json({ error: 'Thiếu mã đơn hoặc email.' }, 400);
  }

  const supabase = getAdminClient();
  const { data, error } = await supabase.rpc('issue_download', {
    p_code: body.code,
    p_email: body.email,
    p_ip_hash: hashIp(req),
    p_user_agent: req.headers.get('user-agent') || '',
  });
  if (error) {
    console.error('issue_download failed:', error.message);
    return json({ error: 'Lỗi hệ thống, vui lòng thử lại.' }, 500);
  }

  const result = data as {
    result: string; file_path?: string; file_name?: string; file_sha256?: string;
    remaining?: number; order_status?: string; amount_paid?: number; amount_due?: number;
  };

  switch (result.result) {
    case 'not_found':
      return json({ error: 'Không tìm thấy đơn hàng khớp mã và email.' }, 404);
    case 'not_paid':
      return json({
        error: 'Đơn hàng chưa thanh toán đủ.',
        status: result.order_status,
        amountPaid: result.amount_paid,
        amountDue: result.amount_due,
      }, 402);
    case 'expired':
      return json({ error: 'Đã quá hạn tải. Vui lòng liên hệ hỗ trợ.' }, 410);
    case 'limit_reached':
      return json({ error: 'Bạn đã dùng hết lượt tải. Vui lòng liên hệ hỗ trợ.' }, 429);
    case 'file_not_ready':
      return json({ error: 'File đang được chuẩn bị, vui lòng thử lại sau.' }, 503);
    case 'ok':
      break;
    default:
      return json({ error: 'Lỗi hệ thống, vui lòng thử lại.' }, 500);
  }

  const { data: signed, error: signError } = await supabase.storage
    .from('releases')
    .createSignedUrl(result.file_path as string, SIGNED_URL_SECONDS, { download: result.file_name });

  if (signError || !signed) {
    // Lượt đã bị trừ trong SQL nhưng chưa có link: ghi log để admin bù lượt nếu cần.
    console.error('createSignedUrl failed:', signError?.message);
    return json({ error: 'Không tạo được link tải, vui lòng thử lại.' }, 500);
  }

  return json({
    url: signed.signedUrl,
    fileName: result.file_name,
    sha256: result.file_sha256,
    remaining: result.remaining,
    expiresInSeconds: SIGNED_URL_SECONDS,
  });
}
