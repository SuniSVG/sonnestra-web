import { NextRequest } from 'next/server';
import { bridgeJson, guardFlowTest } from '@/lib/test-flow/bridge';

export const dynamic = 'force-dynamic';

/** Danh sách project cố định trên VPS (chỉ tên và key). Chỉ admin. */
export async function GET(req: NextRequest) {
  const denied = await guardFlowTest(req);
  if (denied) return denied;
  return bridgeJson('/api/projects');
}
