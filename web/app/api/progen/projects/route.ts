import { NextRequest } from 'next/server';
import { bridgeJson, guardProgen } from '@/lib/progen/bridge';

export const dynamic = 'force-dynamic';

/** Danh sách project cố định trên VPS (chỉ tên và key). Chỉ admin. */
export async function GET(req: NextRequest) {
  const denied = await guardProgen(req);
  if (denied) return denied;
  return bridgeJson('/api/projects');
}
