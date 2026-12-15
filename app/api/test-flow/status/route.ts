import { NextRequest } from 'next/server';
import { bridgeJson, guardFlowTest } from '@/lib/test-flow/bridge';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const denied = await guardFlowTest(req);
  if (denied) return denied;
  return bridgeJson('/api/status');
}
