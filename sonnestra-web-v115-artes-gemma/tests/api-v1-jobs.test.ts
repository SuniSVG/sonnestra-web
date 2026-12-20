import { check } from './assert.ts';
import { classifyJobCreateError } from '../lib/jobs/errors.ts';
import { presentJob } from '../lib/api-v1/present.ts';
import type { VideoJob } from '../lib/types/index.ts';

function testClassify() {
  console.log('  • phân loại lỗi tạo tác vụ');
  const concurrent = classifyJobCreateError('MAX_CONCURRENT_EXCEEDED: Đang có 3 tác vụ.');
  check(concurrent.status === 429, 'vượt số tác vụ đồng thời trả 429');
  check(concurrent.code === 'MAX_CONCURRENT_EXCEEDED', 'mã lỗi đồng thời đúng');
  check(concurrent.message === 'Đang có 3 tác vụ.', 'bỏ tiền tố kỹ thuật khỏi thông báo');

  const credits = classifyJobCreateError('INSUFFICIENT_CREDITS');
  check(credits.status === 402, 'thiếu credit trả 402');
  check(credits.code === 'INSUFFICIENT_CREDITS', 'mã lỗi credit đúng');

  const unknown = classifyJobCreateError('DATABASE_ERROR: connection reset');
  check(unknown.status === 500, 'lỗi lạ trả 500');
  check(unknown.code === 'JOB_CREATION_FAILED', 'lỗi lạ dùng mã chung');
}

function testPresentHidesInternals() {
  console.log('  • trình bày tác vụ không lộ dữ liệu nội bộ');
  const base = {
    id: 'job-1',
    user_id: 'user-1',
    status: 'done',
    prompt: 'Một con mèo',
    options: { service: 'pika', secretPipelineKey: 'x', storagePath: '/private/x.mp4' },
    credit_cost: 5,
    provider: 'pika',
    attempts: 1,
    created_at: '2026-01-01T00:00:00Z',
    output_key: 'user-1/out.mp4',
    kind: 'video',
  } as unknown as VideoJob;

  const view = presentJob(base);
  check(!('options' in view), 'không trả options nội bộ');
  check(!('user_id' in view), 'không trả user_id');
  check(!('output_key' in view), 'không trả đường dẫn lưu trữ');
  check(view.has_file === true, 'job video xong có has_file');

  const pending = presentJob({ ...base, status: 'queued', output_key: null } as unknown as VideoJob);
  check(pending.has_file === false, 'job chưa xong không có file');
  check(pending.result_text === null, 'job chưa xong không có result_text');

  const script = presentJob({ ...base, kind: 'script', output_key: null, result_text: 'Lời thoại' } as unknown as VideoJob);
  check(script.has_file === false, 'kịch bản không có file');
  check(script.result_text === 'Lời thoại', 'kịch bản trả result_text khi xong');
}

function testPresentActionMode() {
  console.log('  • trình bày chế độ hành động (bản x1.25)');
  const base = {
    id: 'job-2',
    user_id: 'user-1',
    status: 'done',
    prompt: 'Một con mèo',
    options: { service: 'pika', actionMode: true },
    credit_cost: 5,
    provider: 'pika',
    attempts: 1,
    created_at: '2026-01-01T00:00:00Z',
    output_key: 'user-1/job-2.mp4',
    fast_output_key: 'user-1/job-2-x125.mp4',
    kind: 'video',
  } as unknown as VideoJob;

  const view = presentJob(base);
  check(view.action_mode === true, 'job bật chế độ hành động có action_mode');
  check(view.has_fast_file === true, 'job có bản x1.25 có has_fast_file');
  check(!('fast_output_key' in view), 'không lộ đường dẫn bản x1.25');
  check(!('options' in view), 'vẫn không trả options');

  const normal = presentJob({ ...base, options: { service: 'pika' }, fast_output_key: null } as unknown as VideoJob);
  check(normal.action_mode === false, 'job thường có action_mode = false');
  check(normal.has_fast_file === false, 'job thường không có bản x1.25');

  const pending = presentJob({ ...base, status: 'running', output_key: null } as unknown as VideoJob);
  check(pending.has_fast_file === false, 'job chưa xong không có bản x1.25');
}

export function runApiJobsTests() {
  console.log('\n📦 Test tác vụ API (/api/v1/jobs)');
  testClassify();
  testPresentHidesInternals();
  testPresentActionMode();
}
