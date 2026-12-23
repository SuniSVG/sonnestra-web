import { ArtesError } from './errors';
import type { DocumentAttachment } from './documents';

/**
 * Chuyển một tài liệu sang VPS để lưu trên đĩa. Web không giữ nội dung tệp.
 * VPS xác thực bằng ARTES_WORKER_SECRET và nhận chủ sở hữu qua header x-artes-owner.
 */
export async function forwardDocument(owner: string, name: string, mime: string, bytes: Buffer): Promise<DocumentAttachment> {
  const url = (process.env.ARTES_UPLOAD_URL || '').trim();
  const secret = (process.env.ARTES_WORKER_SECRET || '').trim();
  if (!url || !secret) throw new ArtesError('internal', 'Chưa cấu hình nơi lưu tài liệu.', 500);

  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/octet-stream',
        'x-artes-secret': secret,
        'x-artes-owner': owner,
        'x-file-name': encodeURIComponent(name),
        'x-file-mime': mime.slice(0, 120),
      },
      body: new Uint8Array(bytes),
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    throw new ArtesError('upstream_unavailable', 'Không kết nối được nơi lưu tài liệu.', 503);
  }
  if (res.status === 413) throw new ArtesError('bad_request', 'Tài liệu quá lớn.', 413);
  if (!res.ok) throw new ArtesError('upstream_unavailable', 'Không lưu được tài liệu. Thử lại sau.', 503);

  const json = (await res.json().catch(() => null)) as { attachment?: DocumentAttachment } | null;
  if (!json?.attachment?.id) throw new ArtesError('upstream_unavailable', 'Phản hồi lưu tài liệu không hợp lệ.', 503);
  return json.attachment;
}
