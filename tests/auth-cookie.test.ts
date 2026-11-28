import { check } from './assert.ts';
import { hasAuthCookie } from '../lib/auth/cookies.ts';
import { authCookieOptions, SUPABASE_AUTH_COOKIE } from '../lib/supabase/config.ts';
import { serializeCookieHeader } from '@supabase/ssr';

export function runAuthCookieTests() {
  console.log('\n🍪 Test cookie phiên cho middleware');
  check(hasAuthCookie(['sn-auth']), 'cookie phiên một phần');
  check(hasAuthCookie(['sn-auth.0', 'sn-auth.1']), 'cookie phiên tách nhiều phần');
  check(hasAuthCookie(['other', 'sn-auth.1']), 'tìm được khi lẫn cookie khác');
  check(!hasAuthCookie([]), 'không có cookie thì không có phiên');
  check(!hasAuthCookie(['sn-authx', 'sn-auth-extra']), 'không nhầm tên cookie gần giống');
  check(!hasAuthCookie(['theme', 'locale']), 'cookie không liên quan thì không tính');
  console.log('  • đủ các trường hợp tên cookie');

  // Cờ Secure: bật trên HTTPS, tắt trên HTTP (cookie Secure bị từ chối trên http:// nên sẽ không đăng nhập được)
  const https = authCookieOptions(true);
  const http = authCookieOptions(false);
  check(https.name === SUPABASE_AUTH_COOKIE && http.name === SUPABASE_AUTH_COOKIE, 'giữ nguyên tên cookie phiên');
  check(https.secure === true, 'HTTPS: cookie phiên có cờ Secure');
  check(http.secure === false, 'HTTP: không bật Secure (tránh mất đăng nhập ở local)');
  const header = serializeCookieHeader(SUPABASE_AUTH_COOKIE, 'x', { path: '/', sameSite: 'lax', ...https });
  check(/;\s*Secure/i.test(header), 'Set-Cookie thực tế chứa Secure');
  console.log('  • cờ Secure của cookie phiên');
}
