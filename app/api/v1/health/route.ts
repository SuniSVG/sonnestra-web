import { NextRequest } from 'next/server';
import { apiOk, apiError } from '@/lib/api-v1/respond';
import { enforceIpLimit } from '@/lib/security/ip-rate-limit';

/**
 * GET /api/v1/health: không cần khóa. Dùng để kiểm tra địa chỉ web và đường truyền trước khi thử khóa
 * (từ PowerShell: Invoke-RestMethod https://ten-mien.com/api/v1/health).
 */
export async function GET(req: NextRequest) {
  const limited = await enforceIpLimit(req, 'v1-health', 120, 60);
  if (limited) return limited;
  return apiOk({ ok: true, service: 'sonnestra', api: 'v1', time: new Date().toISOString() });
}
