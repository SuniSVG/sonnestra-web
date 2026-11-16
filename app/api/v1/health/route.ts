import { apiOk } from '@/lib/api-v1/respond';

/**
 * GET /api/v1/health: không cần khóa. Dùng để kiểm tra địa chỉ web và đường truyền trước khi thử khóa
 * (từ PowerShell: Invoke-RestMethod https://ten-mien.com/api/v1/health).
 */
export async function GET() {
  return apiOk({ ok: true, service: 'sonnestra', api: 'v1', time: new Date().toISOString() });
}
