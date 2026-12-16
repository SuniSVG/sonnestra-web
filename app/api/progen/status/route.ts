import { NextRequest } from 'next/server';
import { bridgeJson, guardProgen } from '@/lib/progen/bridge';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const denied = await guardProgen(req);
  if (denied) return denied;
  return bridgeJson('/api/status');
}
