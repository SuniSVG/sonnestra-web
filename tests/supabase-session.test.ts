import { check } from './assert.ts';
import { readAccessToken, isDocumentNavigation } from '../lib/supabase/session.ts';
import { isSecondaryAuthHostname } from '../lib/supabase/host.ts';

function encodeSession(obj: unknown): string {
  return 'base64-' + Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url');
}

export function runSupabaseSessionTests() {
  console.log('\n--- Supabase session (read-only) tests ---');

  const session = { access_token: 'tok-abc', refresh_token: 'ref-xyz', token_type: 'bearer' };

  // 1. Cookie base64url một mảnh
  check(readAccessToken([{ name: 'sn-auth', value: encodeSession(session) }]) === 'tok-abc', 'base64url cookie parsed');
  console.log('✅ reads access token from base64url cookie');

  // 2. Cookie bị chia nhỏ, đặt không đúng thứ tự vẫn ghép đúng
  const encoded = encodeSession({ ...session, access_token: 'tok-chunked-' + 'x'.repeat(300) });
  const mid = Math.floor(encoded.length / 2);
  const chunks = [
    { name: 'sn-auth.1', value: encoded.slice(mid) },
    { name: 'sn-auth.0', value: encoded.slice(0, mid) },
  ];
  check(readAccessToken(chunks)?.startsWith('tok-chunked-') === true, 'chunked cookie reassembled in order');
  console.log('✅ reassembles chunked cookies regardless of order');

  // 3. Cookie JSON thuần
  check(readAccessToken([{ name: 'sn-auth', value: JSON.stringify(session) }]) === 'tok-abc', 'raw JSON cookie parsed');
  console.log('✅ accepts raw JSON cookie');

  // 4. Cookie hỏng, cookie của dự án khác, không có cookie: đều trả null, không ném lỗi
  check(readAccessToken([{ name: 'sn-auth', value: 'base64-@@@not-valid' }]) === null, 'corrupt cookie yields null');
  check(readAccessToken([{ name: 'sn-authx', value: encodeSession(session) }]) === null, 'lookalike cookie name ignored');
  check(readAccessToken([{ name: 'other', value: encodeSession(session) }]) === null, 'unrelated cookie ignored');
  check(readAccessToken([]) === null, 'no cookie yields null');
  console.log('✅ rejects corrupt, lookalike and missing cookies safely');

  // 5. Phân loại yêu cầu: chỉ điều hướng trang thật mới được làm mới token
  const doc = new Headers({ 'sec-fetch-dest': 'document', accept: 'text/html' });
  check(isDocumentNavigation(doc) === true, 'document navigation detected');

  const rsc = new Headers({ 'sec-fetch-dest': 'empty', rsc: '1', accept: 'text/x-component' });
  check(isDocumentNavigation(rsc) === false, 'RSC fetch is not a document navigation');

  const prefetchChrome = new Headers({ 'sec-fetch-dest': 'document', 'sec-purpose': 'prefetch', accept: 'text/html' });
  check(isDocumentNavigation(prefetchChrome) === false, 'Chrome prefetch is not a document navigation');

  const nextPrefetch = new Headers({ 'sec-fetch-dest': 'document', 'next-router-prefetch': '1' });
  check(isDocumentNavigation(nextPrefetch) === false, 'Next.js prefetch is not a document navigation');

  const legacyDoc = new Headers({ accept: 'text/html,application/xhtml+xml' });
  check(isDocumentNavigation(legacyDoc) === true, 'fallback to accept header when sec-fetch absent');
  console.log('✅ classifies document navigations vs prefetch/RSC requests');

  // 6. Tên miền phụ chỉ đọc phiên, tên miền chính là nơi duy nhất làm mới
  check(isSecondaryAuthHostname('chat.sonnestra.io.vn') === true, 'chat host is read-only for auth');
  check(isSecondaryAuthHostname('platform.sonnestra.io.vn') === true, 'platform host is read-only for auth');
  check(isSecondaryAuthHostname('sonnestra.io.vn') === false, 'primary host is the sole refresher');
  check(isSecondaryAuthHostname('CHAT.sonnestra.io.vn') === true, 'hostname comparison is case-insensitive');
  console.log('✅ only the primary host refreshes; chat and platform are read-only');
}
