/**
 * CORS cho /api/v1. API chỉ nhận API key trong header (không đọc cookie), nên cho phép mọi nguồn gốc là an toàn:
 * trình duyệt của trang khác không có cách nào tự đính kèm khóa. Client ngoài trình duyệt (PowerShell, curl)
 * không cần CORS, nhưng app web khác gọi từ trình duyệt thì cần trả lời được yêu cầu OPTIONS (preflight).
 */
export const API_V1_CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-API-Key, Api-Key, Accept',
  'Access-Control-Expose-Headers': 'Retry-After, Location, WWW-Authenticate',
  'Access-Control-Max-Age': '86400',
};

/** Đường dẫn thuộc API riêng: /api/v1 hoặc /api/v1/... (không gồm /api/v10). */
export function isApiV1Path(pathname: string): boolean {
  return pathname === '/api/v1' || pathname.startsWith('/api/v1/');
}
