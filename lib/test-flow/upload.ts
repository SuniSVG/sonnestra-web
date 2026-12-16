import { createHmac } from 'node:crypto';
import { bridgeBaseUrl } from './bridge';

/** Thời hạn của link tải lên, phải khớp với UPLOAD_TTL_S bên bridge (600 giây). */
const UPLOAD_TTL_S = 600;

/**
 * Tạo link tải lên có chữ ký gửi thẳng tới VPS, nên file lớn không đi qua Netlify (giới hạn ~6 MB).
 * Chữ ký dùng SONNESTRA_MCP_TEST_TOKEN, token không bao giờ được gửi xuống trình duyệt.
 */
export function mintUploadUrl(ext: string): string | null {
  const base = bridgeBaseUrl();
  const token = process.env.SONNESTRA_MCP_TEST_TOKEN?.trim();
  if (!base || !token) return null;
  const exp = Math.floor(Date.now() / 1000) + UPLOAD_TTL_S;
  const sig = createHmac('sha256', token).update(`upload:${exp}`).digest('hex');
  return `${base}/api/uploads?exp=${exp}&sig=${sig}&ext=${encodeURIComponent(ext)}`;
}
