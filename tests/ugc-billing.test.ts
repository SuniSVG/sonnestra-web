import { check } from './assert';
import { estimateUgcRun, ugcVideoCost } from '../lib/ugc/billing';
import { UGC_RUN_START_FEE, UGC_TOKENS_PER_5S, ugcCreditCost } from '../config/pricing';

export function runUgcBillingTests() {
  console.log('\n--- 10. Testing AI UGC billing (100 start + 20 per 5s) ---');
  check(UGC_RUN_START_FEE === 100, 'Mở lượt phải là 100 token');
  check(UGC_TOKENS_PER_5S === 20, 'Mỗi 5 giây video là 20 token');

  // 20 token mỗi 5 giây, làm tròn lên theo đoạn 5 giây
  check(ugcVideoCost(5) === 20, '5 giây = 20 token');
  check(ugcVideoCost(10) === 40, '10 giây = 40 token');
  check(ugcVideoCost(15) === 60, '15 giây = 60 token');
  check(ugcVideoCost(20) === 80, '20 giây = 80 token');
  check(ugcCreditCost(7) === 40, '7 giây làm tròn lên thành 10 giây = 40 token');

  const est = estimateUgcRun([{ durationSec: 15 }, { durationSec: 5 }, { durationSec: 20 }]);
  check(est.startFee === 100, 'Ước tính có phí mở lượt 100');
  check(est.videoCosts.join(',') === '60,20,80', 'Chi phí từng video đúng');
  check(est.total === 100 + 60 + 20 + 80, 'Tổng = phí mở lượt + tổng video');

  const empty = estimateUgcRun([]);
  check(empty.total === 100, 'Lượt rỗng chỉ tính phí mở lượt');
  console.log('✓ Tính token: 100 mở lượt, 20 token mỗi 5 giây, làm tròn lên');
}

import { presentUgcVideo, expectedUgcOutputKey } from '../lib/ugc/present';
import { mediaUriFor } from '../lib/storage';
import type { UgcVideoRow } from '../lib/db/ugc';

export function runUgcPresentationTests() {
  console.log('\n--- 11. Testing AI UGC video presentation and output keys ---');
  const userId = '11111111-2222-4333-8444-555555555555';
  const videoId = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
  const base: UgcVideoRow = {
    id: videoId,
    run_id: 'run-1',
    user_id: userId,
    prompt_id: 'ugc-01',
    title: 'Serum',
    prompt: 'Cô gái thoa serum lên má trước gương, kể da mềm hơn sau một tuần dùng.',
    duration_sec: 15,
    credit_cost: 60,
    status: 'dispatched',
    is_demo: false,
    demo_src: null,
    output_key: null,
    error: null,
    created_at: '2026-11-14T00:00:00Z',
    updated_at: '2026-11-14T00:00:00Z',
  };

  // Chưa sẵn sàng: không có link phát, không lộ output_key
  const pending = presentUgcVideo(base);
  check(pending.playUrl === null, 'Video chưa sẵn sàng không có link phát');
  check(!('outputKey' in (pending as object)) && !('output_key' in (pending as object)), 'Không lộ khóa file ra trình duyệt');

  // Demo: dùng video mẫu, không ký link
  const demo = presentUgcVideo({ ...base, status: 'ready', is_demo: true, demo_src: '/videos/login-bg.mp4', credit_cost: 0 });
  check(demo.playUrl === '/videos/login-bg.mp4', 'Lượt demo phát video mẫu');
  check(demo.isDemo === true, 'Lượt demo được đánh dấu');

  // Sẵn sàng thật: link ký, đúng đường dẫn /ugc/<user>/ugc-<video>.mp4
  process.env.MEDIA_BASE_URL = 'https://media.example.com';
  process.env.STORAGE_SECRET = 'storage_test_secret_0123456789_abcdefgh';
  const key = expectedUgcOutputKey(userId, videoId);
  check(key === `${userId}/ugc-${videoId}.mp4`, 'Khóa file UGC đúng quy ước');
  check(mediaUriFor(key) === `/ugc/${userId}/ugc-${videoId}.mp4`, 'Khóa UGC được phục vụ từ /ugc/');
  const ready = presentUgcVideo({ ...base, status: 'ready', output_key: key }, 1_700_000_000);
  check(!!ready.playUrl && ready.playUrl.startsWith('https://media.example.com/ugc/'), 'Video sẵn sàng có link ký tới media server');
  check(ready.playUrl!.includes('expires=1700000600'), 'Link ký hết hạn sau 10 phút');
  console.log('✓ Trình duyệt chỉ nhận link phát khi video sẵn sàng; khóa file đúng quy ước');
}
