import { NextRequest } from 'next/server';
import { check } from './assert.ts';
import { middleware } from '../middleware.ts';

/** Middleware cho /api/v1: preflight OPTIONS, CORS, và không dính chuyển hướng ngôn ngữ / đăng nhập. */
export async function runApiCorsTests() {
  console.log('\n🌐 Test CORS /api/v1 (middleware)');

  const pre = await middleware(new NextRequest('https://x.vn/api/v1/jobs', {
    method: 'OPTIONS',
    headers: { origin: 'https://other.app', 'access-control-request-method': 'POST', 'access-control-request-headers': 'authorization,content-type' },
  }));
  check(pre.status === 204, 'preflight trả 204');
  check(pre.headers.get('access-control-allow-origin') === '*', 'preflight cho mọi nguồn gốc');
  check(/authorization/i.test(pre.headers.get('access-control-allow-headers') ?? ''), 'preflight cho Authorization');
  check(/POST/.test(pre.headers.get('access-control-allow-methods') ?? ''), 'preflight cho POST');
  console.log('  • preflight OPTIONS');

  const get = await middleware(new NextRequest('https://x.vn/api/v1/me', { headers: { authorization: 'Bearer snk_x' } }));
  check(get.status === 200 && get.headers.get('access-control-allow-origin') === '*', 'GET có CORS');
  check(!get.headers.get('location'), 'GET không bị chuyển hướng');
  console.log('  • GET có CORS');

  // Tham số ?code= (đăng nhập lạc) và cookie tiếng Anh không được làm API chuyển hướng
  const code = await middleware(new NextRequest('https://x.vn/api/v1/me?code=abc'));
  check(!code.headers.get('location'), '?code= không chuyển hướng API');
  const en = await middleware(new NextRequest('https://x.vn/api/v1/me', { headers: { cookie: 'sn_locale=en', accept: 'text/html' } }));
  check(!en.headers.get('location'), 'cookie ngôn ngữ không chuyển hướng API');
  console.log('  • API không bị chuyển hướng');

  const page = await middleware(new NextRequest('https://x.vn/pricing'));
  check(page.headers.get('access-control-allow-origin') === null, 'trang thường không mở CORS');
  const internal = await middleware(new NextRequest('https://x.vn/api/jobs'));
  check(internal.headers.get('access-control-allow-origin') === null, 'API nội bộ (cookie) không mở CORS');
  console.log('  • trang và API nội bộ không mở CORS');
}
