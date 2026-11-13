import { check } from './assert';
import { signN8nBody, verifyN8nSignature } from '../lib/n8n';
import { filmCallbackSchema } from '../lib/film/contract';
import { isTokenBreakdown } from '../lib/tokens/types';

const SECRET = 'test_secret_0123456789_abcdefghijklmnop';
const BODY = '{"jobId":"6f1d3c0e-1111-4aaa-9bbb-222233334444","status":"done","videos":[]}';

export function runN8nSignatureTests() {
  console.log('\n--- 7. Testing n8n HMAC signature and film contract ---');
  const now = 1_700_000_000;
  const ts = String(now);
  const sig = signN8nBody(BODY, now, SECRET);

  check(verifyN8nSignature(BODY, ts, sig, SECRET, now), 'Valid signature must verify');
  check(!verifyN8nSignature(BODY + ' ', ts, sig, SECRET, now), 'Tampered body must be rejected');
  check(!verifyN8nSignature(BODY, ts, sig, 'wrong_secret_0123456789_abcdefghijklmnop', now), 'Wrong secret must be rejected');
  check(!verifyN8nSignature(BODY, ts, sig, SECRET, now + 301), 'Signature older than 300s must be rejected (replay)');
  check(!verifyN8nSignature(BODY, ts, sig, SECRET, now - 301), 'Signature from the future beyond skew must be rejected');
  check(!verifyN8nSignature(BODY, null, sig, SECRET, now), 'Missing timestamp must be rejected');
  check(!verifyN8nSignature(BODY, ts, 'abc', SECRET, now), 'Short signature must be rejected without throwing');
  check(!verifyN8nSignature(BODY, 'not-a-number', sig, SECRET, now), 'Non-numeric timestamp must be rejected');
  console.log('✓ HMAC: valid, tampered, wrong secret, replay and malformed cases');

  const ok = filmCallbackSchema.safeParse({
    jobId: '6f1d3c0e-1111-4aaa-9bbb-222233334444',
    status: 'done',
    videos: [{ nodeId: 'video-1', file: 'film/abc/look-1.mp4', durationSec: 5 }],
  });
  check(ok.success, 'Valid film callback must parse');
  check(!filmCallbackSchema.safeParse({ jobId: 'not-uuid', status: 'done' }).success, 'Non-uuid jobId must be rejected');
  check(!filmCallbackSchema.safeParse({ jobId: '6f1d3c0e-1111-4aaa-9bbb-222233334444', status: 'hacked' }).success, 'Unknown status must be rejected');
  console.log('✓ Film callback contract validation');

  check(isTokenBreakdown({ balance: 10, permanent: 0, plan: null }), 'Valid breakdown must pass guard');
  check(!isTokenBreakdown({ balance: '10' }), 'String balance must fail guard');
  check(!isTokenBreakdown(null), 'Null must fail guard');
  console.log('✓ Token breakdown guard');
  console.log('All n8n signature tests passed!\n');
}
