import { check } from './assert.ts';
import { visitorKeyFor, clientIp, VIEW_DEDUPE_WINDOW_HOURS } from '../lib/public-videos/dedupe.ts';

export function runPublicVideoDedupeTests() {
  console.log('\n--- Testing Public Video View Dedupe (3 giờ) ---');

  check(VIEW_DEDUPE_WINDOW_HOURS === 3, 'Cửa sổ khử trùng lặp phải là 3 giờ');
  console.log('✓ Cửa sổ khử trùng lặp là 3 giờ');

  // Khóa khách: ổn định cho cùng IP + trình duyệt, khác khi đổi một trong hai
  const k1 = visitorKeyFor('1.2.3.4', 'Mozilla/5.0', 'secret-abcdef');
  check(k1 === visitorKeyFor('1.2.3.4', 'Mozilla/5.0', 'secret-abcdef'), 'Khóa khách phải ổn định');
  check(k1 !== visitorKeyFor('1.2.3.5', 'Mozilla/5.0', 'secret-abcdef'), 'Khác IP phải ra khóa khác');
  check(k1 !== visitorKeyFor('1.2.3.4', 'Chrome/120', 'secret-abcdef'), 'Khác trình duyệt phải ra khóa khác');
  check(k1 !== visitorKeyFor('1.2.3.4', 'Mozilla/5.0', 'other-secret-xyz'), 'Khác khóa bí mật phải ra khóa khác');
  check(!k1.includes('1.2.3.4'), 'Khóa không được chứa IP thô');
  check(/^[0-9a-f]{64}$/.test(k1), 'Khóa phải là hex SHA-256 (64 ký tự)');
  console.log('✓ Khóa khách ổn định, không lộ IP');

  // Lấy IP: Netlify trước, rồi X-Forwarded-For (địa chỉ đầu)
  check(clientIp(new Headers({ 'x-nf-client-connection-ip': '9.9.9.9', 'x-forwarded-for': '1.1.1.1' })) === '9.9.9.9', 'Phải ưu tiên header Netlify');
  check(clientIp(new Headers({ 'x-forwarded-for': '2.2.2.2, 3.3.3.3' })) === '2.2.2.2', 'Phải lấy địa chỉ đầu của X-Forwarded-For');
  check(clientIp(new Headers()) === 'unknown', 'Không có header thì trả về unknown');
  console.log('✓ Lấy IP người gọi đúng thứ tự ưu tiên');
}
