import { check } from './assert.ts';
import { planCapacity, planPercent, tokenMeterModel } from '../lib/tokens/meter.ts';
import type { PlanBreakdown } from '../lib/tokens/types.ts';

function plan(over: Partial<PlanBreakdown> = {}): PlanBreakdown {
  return {
    id: 'pack_starter',
    name: 'Gói khởi đầu',
    expires_at: '2026-12-13T00:00:00Z',
    period_days: 30,
    days_left: 30,
    daily: 10,
    main_tokens: 800,
    planned_total: 1100,
    period_granted: 1100,
    period_remaining: 67,
    regen_today: 0,
    regen_period_total: 300,
    next_regen_at: '2026-11-14T00:00:00Z',
    ...over,
  };
}

function testPercent() {
  console.log('  • phần trăm token gói');
  check(planPercent(plan({ period_remaining: 67, planned_total: 1100 })) === 6, '67 / 1100 làm tròn thành 6%');
  check(planPercent(plan({ period_remaining: 0 })) === 0, 'hết token gói thì 0%');
  check(planPercent(plan({ period_remaining: 1100, planned_total: 1100 })) === 100, 'đầy thì 100%');
}

function testCapacityNeverBelowRemaining() {
  console.log('  • mẫu số không nhỏ hơn số còn lại (không vượt 100%)');
  const p = plan({ planned_total: 1000, period_granted: 1000, period_remaining: 1200 });
  check(planCapacity(p) === 1200, 'mẫu số lấy số lớn nhất trong ba giá trị');
  check(planPercent(p) === 100, 'vượt tổng dự kiến vẫn giới hạn ở 100%');
  check(planPercent(plan({ planned_total: 0, period_granted: 0, period_remaining: 0 })) === 0, 'tổng bằng 0 không chia cho 0');
}

function testModelWithPlan() {
  console.log('  • nội dung khi có gói');
  const m = tokenMeterModel(67, plan(), 0);
  check(m.percent === 6, 'phần trăm đúng');
  check(m.detail === 'Gói 67/1.100 · Nạp 0', `dòng chi tiết hiển thị số rõ ràng, có "${m.detail}"`);
  check(m.tooltip.includes('Số dư 67 token = gói 67 + nạp thêm 0'), 'gợi ý giải thích số dư = gói + nạp thêm');
}

function testModelPermanentOnly() {
  console.log('  • nội dung khi không có gói');
  const m = tokenMeterModel(50, null, 50);
  check(m.percent === null, 'không có gói thì không có thanh');
  check(m.detail === 'Nạp thêm 50', 'chỉ nói phần nạp thêm');
}

function testModelUnknownPermanent() {
  console.log('  • chưa có chi tiết từ máy chủ: không hiện số 0 sai');
  const withPlan = tokenMeterModel(67, plan(), null);
  check(withPlan.detail === 'Gói 67/1.100', 'bỏ phần Nạp khi chưa biết');
  check(!withPlan.tooltip.includes('nạp thêm 0'), 'gợi ý không khẳng định nạp thêm 0');
  const noPlan = tokenMeterModel(67, null, null);
  check(noPlan.detail === '', 'không có chi tiết khi chưa biết gì');
}

export function runTokenMeterTests() {
  console.log('\n--- Hiển thị token trên thanh điều hướng (web) ---');
  testPercent();
  testCapacityNeverBelowRemaining();
  testModelWithPlan();
  testModelPermanentOnly();
  testModelUnknownPermanent();
}
