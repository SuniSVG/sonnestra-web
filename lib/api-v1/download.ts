/**
 * Hàm thuần cho endpoint tải file của /api/v1. Không import gì nên test chạy độc lập.
 * Link media có chữ ký hết hạn sau MEDIA_LINK_TTL_SECONDS; mỗi lần gọi endpoint đều tạo link mới.
 */

export const MEDIA_LINK_TTL_SECONDS = 600;

const CONTENT_TYPES: Record<string, string> = {
  mp4: 'video/mp4',
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
};

/** Đuôi file (chữ thường) lấy từ output_key, ví dụ "abc/xyz.mp4" → "mp4". */
export function fileExtension(outputKey: string): string | null {
  const m = /\.([A-Za-z0-9]+)$/.exec(outputKey);
  return m ? m[1].toLowerCase() : null;
}

export function contentTypeFor(outputKey: string): string {
  const ext = fileExtension(outputKey);
  return (ext && CONTENT_TYPES[ext]) || 'application/octet-stream';
}

/** Tên gợi ý khi lưu về máy: sonnestra-<jobId>.<đuôi>. */
export function downloadFilename(jobId: string, outputKey: string): string {
  const ext = fileExtension(outputKey) ?? 'bin';
  return `sonnestra-${jobId}.${ext}`;
}

export interface DownloadPayload {
  url: string;
  expires_in: number;
  expires_at: string;
  content_type: string;
  filename: string;
}

export function buildDownloadPayload(args: {
  jobId: string;
  outputKey: string;
  url: string;
  nowSeconds: number;
}): DownloadPayload {
  const expiresAt = args.nowSeconds + MEDIA_LINK_TTL_SECONDS;
  return {
    url: args.url,
    expires_in: MEDIA_LINK_TTL_SECONDS,
    expires_at: new Date(expiresAt * 1000).toISOString(),
    content_type: contentTypeFor(args.outputKey),
    filename: downloadFilename(args.jobId, args.outputKey),
  };
}

export type DownloadFormat = 'redirect' | 'json';

/** ?format= bỏ trống hoặc "redirect" → 302 (mặc định). "json" → trả link trong JSON. Giá trị khác → null (lỗi). */
export function parseDownloadFormat(raw: string | null): DownloadFormat | null {
  if (raw === null || raw === '' || raw === 'redirect') return 'redirect';
  if (raw === 'json') return 'json';
  return null;
}
