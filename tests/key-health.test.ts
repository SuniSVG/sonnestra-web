import { check } from './assert.ts';
import { buildKeyHealth, keyStatus, type KeyHealthRow } from '../lib/admin/key-health.ts';

const NOW = Date.parse('2026-12-09T10:00:00Z');
const base: KeyHealthRow = {
  id: '1', provider: 'gemini', label: 'g-1', enabled: true, in_flight: 0, max_concurrent: 1,
  cooldown_until: null, cooldown_reason: null, ok_count: 0, quota_hits: 0, last_used_at: null, last_error: null,
};

export function runKeyHealthTests() {
  console.log('\n--- Testing sức khỏe cụm khóa provider ---');
  check(keyStatus({ ...base }, NOW) === 'ready', 'Khóa bật, không nghỉ, không bận là sẵn sàng');
  check(keyStatus({ ...base, enabled: false }, NOW) === 'disabled', 'Khóa tắt là disabled');
  check(keyStatus({ ...base, in_flight: 1 }, NOW) === 'busy', 'Đang chạy job là busy');
  check(keyStatus({ ...base, cooldown_until: '2026-12-09T11:00:00Z', cooldown_reason: 'quota' }, NOW) === 'exhausted', 'Hết quota còn hiệu lực là exhausted');
  check(keyStatus({ ...base, cooldown_until: '2026-12-09T11:00:00Z', cooldown_reason: 'auth' }, NOW) === 'resting', 'Nghỉ vì lỗi xác thực là resting');
  check(keyStatus({ ...base, cooldown_until: '2026-12-09T09:00:00Z', cooldown_reason: 'quota' }, NOW) === 'ready', 'Hết thời gian nghỉ thì không còn exhausted');
  check(keyStatus({ ...base, cooldown_reason: 'quota', quota_hits: 4 }, NOW) === 'ready', 'Lý do quota còn lưu nhưng không nghỉ thì vẫn sẵn sàng');
  console.log('✓ Trạng thái từng khóa đúng');

  const { keys, providers } = buildKeyHealth([
    { ...base, id: 'a', label: 'z', ok_count: 5, quota_hits: 2, cooldown_until: '2026-12-09T11:00:00Z', cooldown_reason: 'quota', last_error: '429' },
    { ...base, id: 'b', label: 'a', ok_count: 3 },
    { ...base, id: 'c', provider: 'hf', label: 'h-1', in_flight: 1, quota_hits: 1 },
    { ...base, id: 'd', provider: 'hf', label: 'h-2', enabled: false },
  ], NOW);
  check(keys[0].id === 'a', 'Khóa đang hết quota xếp đầu tiên');
  const gem = providers.find((p) => p.provider === 'gemini')!;
  check(gem.total === 2 && gem.exhausted === 1 && gem.ready === 1, 'Tổng hợp Gemini: 2 khóa, 1 hết quota, 1 sẵn sàng');
  check(gem.quotaHitsTotal === 2 && gem.okCountTotal === 8 && gem.keysWithError === 1, 'Tổng lần hết quota, thành công và khóa có lỗi');
  const hf = providers.find((p) => p.provider === 'hf')!;
  check(hf.busy === 1 && hf.disabled === 1 && hf.quotaHitsTotal === 1, 'Nhóm HF: 1 bận, 1 tắt, 1 lần hết quota');
  check(providers.map((p) => p.provider).join(',') === 'gemini,hf', 'Nhóm sắp theo tên provider');
  console.log('✓ Tổng hợp theo nhà cung cấp đúng');
}
