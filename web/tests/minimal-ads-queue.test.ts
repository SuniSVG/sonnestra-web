import { check } from './assert.ts';
import { laneOf, laneLimit, aheadInLane } from '../lib/jobs/lane.ts';

/** Hàng chờ Minimal Ads: quy tắc làn và số job phía trước. Khớp với worker/lane.ts trên VPS. */
export function runMinimalAdsQueueTests() {
  console.log('\n🧾 Test hàng chờ Minimal Ads');

  check(laneOf('minimal_ads') === 'minimal_ads', 'minimal_ads thuộc làn riêng');
  check(laneOf('video') === null && laneOf('image') === null && laneOf(null) === null, 'loại khác không có làn');

  check(laneLimit('minimal_ads', {}) === 1, 'mặc định làn Minimal Ads là 1 job');
  check(laneLimit('minimal_ads', { MINIMAL_ADS_CONCURRENCY: '2' }) === 2, 'đọc MINIMAL_ADS_CONCURRENCY');
  check(laneLimit('minimal_ads', { MINIMAL_ADS_CONCURRENCY: '0' }) === 1, 'giá trị 0 đưa về 1');
  check(laneLimit('minimal_ads', { MINIMAL_ADS_CONCURRENCY: '99' }) === 4, 'giới hạn trên là 4');

  // Làn trống, không có job nào chờ: đến lượt ngay
  check(aheadInLane({ runningInLane: 0, queuedAhead: 0, limit: 1 }) === 0, 'làn trống: 0 phía trước');
  // Một job đang render, job mới là số 1 trong hàng chờ
  check(aheadInLane({ runningInLane: 1, queuedAhead: 0, limit: 1 }) === 1, 'một job đang chạy (limit 1): còn 1 phía trước');
  // Một đang chạy và hai đang chờ trước: còn 3 phía trước
  check(aheadInLane({ runningInLane: 1, queuedAhead: 2, limit: 1 }) === 3, 'đang chạy 1 và chờ trước 2 thì còn 3');
  // Làn cho 2 job, đang chạy 1: job mới vào slot trống ngay, không phải chờ
  check(aheadInLane({ runningInLane: 1, queuedAhead: 0, limit: 2 }) === 0, 'limit 2 còn chỗ: không phải chờ');
  // Làn cho 2 job, đang đủ 2 và chờ trước 1
  check(aheadInLane({ runningInLane: 2, queuedAhead: 1, limit: 2 }) === 2, 'limit 2 đầy: 1 chờ trước + 1 đang chạy');
}
