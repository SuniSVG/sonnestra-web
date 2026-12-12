import { check } from './assert.ts';
import { hashKey, clientIp } from '../lib/free-anon/actor.ts';
import { FREE_VIDEO } from '../config/free-video.ts';
import { FREE_IMAGE } from '../config/free-image.ts';

/** Yêu cầu giả, chỉ cần headers.get cho hàm clientIp. */
function fakeReq(headers: Record<string, string>) {
  const map = new Map(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
  return { headers: { get: (k: string) => map.get(k.toLowerCase()) ?? null } } as unknown as Parameters<typeof clientIp>[0];
}

export function runFreeAnonTests() {
  console.log('\n--- Testing free features for guests ---');

  // Khóa đã băm: ổn định, khác nhau theo loại và giá trị, và không chứa giá trị gốc
  const a = hashKey('ip', '203.0.113.5');
  check(a === hashKey('ip', '203.0.113.5'), 'Cùng IP phải ra cùng khóa');
  check(a !== hashKey('ip', '203.0.113.6'), 'IP khác phải ra khóa khác');
  check(a !== hashKey('device', '203.0.113.5'), 'Thiết bị và IP không được va chạm khóa');
  check(!a.includes('203.0.113.5') && a.length === 64, 'Khóa phải là SHA-256 hex, không lộ giá trị gốc');
  console.log('✓ Băm khóa thiết bị và IP');

  // IP: ưu tiên header của Netlify, rồi x-forwarded-for (phần đầu), rồi x-real-ip
  check(clientIp(fakeReq({ 'x-nf-client-connection-ip': '198.51.100.7', 'x-forwarded-for': '10.0.0.1' })) === '198.51.100.7', 'Ưu tiên x-nf-client-connection-ip');
  check(clientIp(fakeReq({ 'x-forwarded-for': '198.51.100.8, 10.0.0.2' })) === '198.51.100.8', 'x-forwarded-for lấy địa chỉ đầu tiên');
  check(clientIp(fakeReq({ 'x-real-ip': '198.51.100.9' })) === '198.51.100.9', 'Dự phòng x-real-ip');
  check(clientIp(fakeReq({})) === 'unknown', 'Không có header thì là unknown');
  console.log('✓ Xác định IP của khách');

  // Hạn mức khách phải thấp hơn hạn mức thành viên, và mạng (IP) có hạn mức rộng hơn thiết bị
  check(FREE_VIDEO.guestDailyLimit <= FREE_VIDEO.userDailyLimit, 'Khách không được có nhiều lượt video hơn thành viên');
  check(FREE_IMAGE.guestDailyLimit <= FREE_IMAGE.userDailyLimit, 'Khách không được có nhiều lượt ảnh hơn thành viên');
  check(FREE_VIDEO.guestIpDailyLimit >= FREE_VIDEO.guestDailyLimit, 'Hạn mức IP video phải không nhỏ hơn hạn mức thiết bị');
  check(FREE_IMAGE.guestIpDailyLimit >= FREE_IMAGE.guestDailyLimit, 'Hạn mức IP ảnh phải không nhỏ hơn hạn mức thiết bị');
  console.log('✓ Hạn mức khách hợp lý');
}
