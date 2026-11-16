import { check } from './assert.ts';
import {
  REDEEM_CODE_RE,
  formatRedeemCode,
  generateRedeemCode,
  normalizeRedeemCode,
  redeemHttpStatus,
  redeemMessage,
  type RedeemResult,
  type RedeemStatus,
} from '../lib/redeem/format.ts';
import { createRedeemCodesSchema, redeemCodeSchema, updateRedeemCodeSchema } from '../lib/validations/api.ts';
import { clientIp } from '../lib/http/client-ip.ts';
import { ledgerLabel } from '../lib/tokens/types.ts';

function headers(map: Record<string, string>) {
  return { get: (k: string) => map[k.toLowerCase()] ?? null };
}

export function runRedeemTests() {
  console.log('\n--- Mã quà tặng (nhập mã nhận token) ---');

  // 1. Chuẩn hóa: phải khớp hàm SQL normalize_redeem_code
  check(normalizeRedeemCode(' camon-2026 ') === 'CAMON2026', 'bỏ khoảng trắng, gạch, viết hoa');
  check(normalizeRedeemCode('ab_cd.12/34') === 'ABCD1234', 'bỏ mọi ký tự không phải chữ/số');
  check(normalizeRedeemCode('') === '', 'chuỗi rỗng');
  check(formatRedeemCode('ABCD1234') === 'ABCD-1234', 'nhóm 4 ký tự');
  check(formatRedeemCode('ABCDEF') === 'ABCD-EF', 'nhóm cuối ngắn');
  check(REDEEM_CODE_RE.test('CAMON2026') && !REDEEM_CODE_RE.test('ABC') && !REDEEM_CODE_RE.test('abcd1234'), 'regex mã chuẩn hóa');
  console.log('✓ Chuẩn hóa và định dạng mã');

  // 2. Sinh mã
  const alphabet = new Set('ABCDEFGHJKMNPQRSTUVWXYZ23456789');
  const seen = new Set<string>();
  for (let i = 0; i < 2000; i++) {
    const c = generateRedeemCode(8);
    check(c.length === 8, 'đúng độ dài 8');
    check([...c].every((ch) => alphabet.has(ch)), 'chỉ dùng ký tự không gây nhầm (không 0/O/1/I/L)');
    check(REDEEM_CODE_RE.test(c), 'mã sinh ra hợp lệ với regex');
    seen.add(c);
  }
  check(seen.size === 2000, 'không trùng trong 2000 mã');
  // Giá trị byte lệch (>= limit) phải bị bỏ, không được tạo ký tự thiên lệch
  const biased = generateRedeemCode(4, () => new Uint8Array([255, 254, 253, 0, 1, 2, 3, 4]));
  check(biased === 'ABCD', 'bỏ byte lệch, lấy byte hợp lệ: ' + biased);
  console.log('✓ Sinh mã ngẫu nhiên');

  // 3. Schema người dùng nhập
  check(redeemCodeSchema.parse({ code: ' camon-2026 ' }).code === 'CAMON2026', 'schema chuẩn hóa');
  for (const bad of ['', 'abc', '!!!!', 'x'.repeat(65), 'A'.repeat(33)]) {
    check(!redeemCodeSchema.safeParse({ code: bad }).success, `từ chối mã sai: ${JSON.stringify(bad).slice(0, 20)}`);
  }
  check(!redeemCodeSchema.safeParse({}).success, 'thiếu trường code');
  console.log('✓ Schema nhập mã');

  // 4. Schema admin
  const ok = createRedeemCodesSchema.safeParse({ tokens: 20 });
  check(ok.success && ok.data.requirePurchase === true && ok.data.count === 1, 'mặc định: phải từng mua, 1 mã');
  check(!createRedeemCodesSchema.safeParse({ tokens: 0 }).success, 'token phải >= 1');
  check(!createRedeemCodesSchema.safeParse({ tokens: 100001 }).success, 'token tối đa 100.000');
  check(!createRedeemCodesSchema.safeParse({ tokens: 5, count: 101 }).success, 'tối đa 100 mã mỗi lần');
  check(!createRedeemCodesSchema.safeParse({ tokens: 5, code: 'TET2027', count: 5 }).success, 'mã tự đặt không đi cùng số lượng > 1');
  check(!createRedeemCodesSchema.safeParse({ tokens: 5, code: 'ab' }).success, 'mã tự đặt quá ngắn');
  check(!createRedeemCodesSchema.safeParse({ tokens: 5, expiresAt: '2020-01-01T00:00:00Z' }).success, 'hạn trong quá khứ');
  const future = new Date(Date.now() + 86_400_000).toISOString();
  check(createRedeemCodesSchema.safeParse({ tokens: 5, expiresAt: future }).success, 'hạn tương lai hợp lệ');
  check(
    createRedeemCodesSchema.parse({ tokens: 5, code: 'tet-2027' }).code === 'TET2027',
    'mã tự đặt được chuẩn hóa'
  );
  check(!updateRedeemCodeSchema.safeParse({ id: 'khong-phai-uuid', active: false }).success, 'id phải là uuid');
  check(
    updateRedeemCodeSchema.safeParse({ id: '11111111-1111-4111-8111-111111111111', active: false }).success,
    'cập nhật hợp lệ'
  );
  console.log('✓ Schema tạo mã (admin)');

  // 5. Thông báo và mã HTTP: mọi trạng thái đều có chữ, không để lọt chuỗi rỗng
  const statuses: RedeemStatus[] = [
    'ok', 'invalid', 'expired', 'exhausted', 'already_redeemed', 'not_eligible',
    'locked', 'rate_limited', 'daily_limit', 'lifetime_limit', 'user_not_found',
  ];
  for (const status of statuses) {
    for (const en of [false, true]) {
      check(redeemMessage({ status, tokens: 5, limit: 3, retry_after_seconds: 120 }, en).length > 5, `thông báo ${status}/${en ? 'en' : 'vi'}`);
    }
  }
  check(redeemHttpStatus('ok') === 200 && redeemHttpStatus('invalid') === 400, 'mã HTTP ok/invalid');
  check(redeemHttpStatus('locked') === 429 && redeemHttpStatus('rate_limited') === 429, 'khóa tạm = 429');
  check(redeemHttpStatus('not_eligible') === 409 && redeemHttpStatus('expired') === 410, 'mã HTTP điều kiện/hết hạn');

  const need = (r: RedeemResult, en = false) => redeemMessage(r, en);
  check(need({ status: 'not_eligible', requirement: 'purchase' }).includes('từng mua'), 'chưa mua: nói rõ cần mua');
  check(need({ status: 'not_eligible', requirement: 'purchase' }, true).includes('purchased before'), 'chưa mua (EN)');
  check(need({ status: 'not_eligible', requirement: 'min_orders', need: 3, have: 1 }).includes('3'), 'cần 3 đơn');
  check(need({ status: 'not_eligible', requirement: 'min_spend', need: 100000, have: 59000 }).includes('59.000'), 'tổng mua');
  check(need({ status: 'not_eligible', requirement: 'account_age', retry_after_seconds: 7200 }).includes('2 giờ'), 'tuổi tài khoản: đổi sang giờ');
  check(redeemMessage({ status: 'locked', retry_after_seconds: 45 }).includes('45 giây'), 'khóa: giây');
  check(redeemMessage({ status: 'locked', retry_after_seconds: 600 }).includes('10 phút'), 'khóa: phút');
  check(redeemMessage({ status: 'daily_limit', limit: 3 }).includes('3'), 'nêu hạn mức ngày');
  console.log('✓ Thông báo và mã HTTP');

  // 6. IP khách
  check(clientIp(headers({ 'x-nf-client-connection-ip': '203.0.113.5' })) === '203.0.113.5', 'ưu tiên header của Netlify');
  check(clientIp(headers({ 'x-forwarded-for': '198.51.100.7, 10.0.0.1' })) === '198.51.100.7', 'lấy IP đầu của x-forwarded-for');
  check(clientIp(headers({ 'x-nf-client-connection-ip': '2001:db8::1' })) === '2001:db8::1', 'IPv6');
  check(clientIp(headers({})) === null, 'không có header = null');
  check(clientIp(headers({ 'x-forwarded-for': "1.2.3.4'; DROP TABLE" })) === null, 'giá trị lạ bị bỏ');
  console.log('✓ Lấy IP khách');

  // 7. Nhãn sổ cái
  check(ledgerLabel('redeem_code') === 'Nhập mã quà tặng', 'nhãn sổ cái (vi)');
  check(ledgerLabel('redeem_code', true) === 'Gift code redeemed', 'nhãn sổ cái (en)');
  console.log('✓ Nhãn sổ cái');

  console.log('All Redeem tests passed!\n');
}
