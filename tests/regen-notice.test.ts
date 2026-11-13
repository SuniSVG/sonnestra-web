import { check } from './assert.ts';
import { regenGain } from '../lib/tokens/regen.ts';
import type { PlanBreakdown } from '../lib/tokens/types.ts';

function plan(total: number, expires = '2026-12-13T00:00:00Z'): PlanBreakdown {
  return {
    id: 'member_starter', name: 'Gói Khởi Đầu', expires_at: expires, period_days: 30, days_left: 30,
    daily: 20, main_tokens: 80, planned_total: 680, period_granted: 80 + total, period_remaining: 0,
    regen_today: 0, regen_period_total: total, next_regen_at: '2026-11-14T00:00:00+07:00',
  };
}

export function runRegenNoticeTests() {
  console.log('\n--- Thông báo token hồi ---');

  // Lần đầu thấy tài khoản: chỉ ghi mốc, không báo
  const first = regenGain(null, 'u1', plan(20));
  check(first.gain === 0, 'lần đầu không được báo');
  check(first.next?.total === 20, 'lần đầu phải ghi mốc hiện tại');

  // Hồi thêm 20 trong cùng kỳ: báo đúng 20
  const day2 = regenGain(first.next, 'u1', plan(40));
  check(day2.gain === 20, 'hồi thêm 20 phải báo 20');

  // Tải lại cùng số: không báo lại (mỗi đợt hồi chỉ báo một lần)
  const again = regenGain(day2.next, 'u1', plan(40));
  check(again.gain === 0, 'cùng số không được báo lại');

  // Nhiều ngày chưa mở trang: báo tổng phần đã hồi
  const gap = regenGain(again.next, 'u1', plan(100));
  check(gap.gain === 60, 'bỏ 3 ngày phải báo 60');

  // Kỳ gói mới: mọi token hồi là mới
  const renewed = regenGain(gap.next, 'u1', plan(20, '2027-01-13T00:00:00Z'));
  check(renewed.gain === 20, 'kỳ gói mới phải báo toàn bộ phần đã hồi');

  // Đổi tài khoản: không dùng mốc của người khác
  const other = regenGain(renewed.next, 'u2', plan(20, '2027-01-13T00:00:00Z'));
  check(other.gain === 0, 'tài khoản khác không được kế thừa mốc');

  // Không có gói: không đổi gì
  const noPlan = regenGain(day2.next, 'u1', null);
  check(noPlan.gain === 0 && noPlan.next === day2.next, 'không có gói thì giữ nguyên mốc');

  console.log('✓ Thông báo token hồi');
}
