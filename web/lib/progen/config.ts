/** Cấu hình bridge thuần (không import Supabase), để test chạy được độc lập. */

/** Đọc NODE_ENV lúc gọi (không cache lúc load module). */
export function isProd(): boolean {
  return process.env.NODE_ENV === "production";
}

/**
 * Địa chỉ bridge. Trên production bắt buộc https (trừ localhost), để token
 * không bao giờ bị gửi qua đường truyền không mã hóa.
 */
export function bridgeBaseUrl(): string | null {
  const raw = process.env.PROGEN_BRIDGE_URL?.trim();
  if (!raw) return null;
  const base = raw.replace(/\/+$/, "");
  if (isProd()) {
    let url: URL;
    try {
      url = new URL(base);
    } catch {
      return null;
    }
    const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (url.protocol !== "https:" && !local) return null;
  }
  return base;
}

/** Thông điệp chung khi lỗi từ VPS. Không trả chi tiết nội bộ về trình duyệt. */
export const BRIDGE_ERROR_MESSAGE = "Progen đang không phản hồi đúng. Thử lại sau.";

/** Header cho mọi phản hồi của Progen: không cache, không đoán kiểu MIME. */
export const SAFE_HEADERS: Record<string, string> = {
  "cache-control": "private, no-store",
  "x-content-type-options": "nosniff",
};
