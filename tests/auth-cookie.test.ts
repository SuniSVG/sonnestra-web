import { check } from './assert.ts';
import { hasAuthCookie } from '../lib/auth/cookies.ts';

export function runAuthCookieTests() {
  console.log('\n🍪 Test cookie phiên cho middleware');
  check(hasAuthCookie(['sn-auth']), 'cookie phiên một phần');
  check(hasAuthCookie(['sn-auth.0', 'sn-auth.1']), 'cookie phiên tách nhiều phần');
  check(hasAuthCookie(['other', 'sn-auth.1']), 'tìm được khi lẫn cookie khác');
  check(!hasAuthCookie([]), 'không có cookie thì không có phiên');
  check(!hasAuthCookie(['sn-authx', 'sn-auth-extra']), 'không nhầm tên cookie gần giống');
  check(!hasAuthCookie(['theme', 'locale']), 'cookie không liên quan thì không tính');
  console.log('  • đủ các trường hợp tên cookie');
}
