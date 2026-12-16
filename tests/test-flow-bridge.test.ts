import { flowTestGenerateSchema, isSafeFileName, isValidJobId } from '../lib/test-flow/validate.ts';
import { check } from './assert.ts';

const base = {
  kind: 'video',
  prompt: 'Cảnh biển hoàng hôn',
  model: 'veo-3.1-fast',
  ratio: '9:16',
  duration: 8,
  project_key: 'chu-cho',
  auto_confirm: false,
};

export function runTestFlowBridgeTests() {
  console.log('\n--- Test Flow bridge (/test) ---');

  check(flowTestGenerateSchema.safeParse(base).success, 'video hợp lệ phải qua');
  check(flowTestGenerateSchema.safeParse({ ...base, kind: 'image', ratio: '1:1', duration: undefined, count: 2 }).success,
    'ảnh hợp lệ phải qua');
  console.log('✓ Chấp nhận yêu cầu video và ảnh hợp lệ');

  check(!flowTestGenerateSchema.safeParse({ ...base, duration: 5 }).success, 'thời lượng 5 phải bị từ chối');
  check(!flowTestGenerateSchema.safeParse({ ...base, ratio: '1:1' }).success, 'video 1:1 phải bị từ chối');
  check(!flowTestGenerateSchema.safeParse({ ...base, prompt: '   ' }).success, 'prompt rỗng phải bị từ chối');
  check(!flowTestGenerateSchema.safeParse({ ...base, prompt: 'a'.repeat(2001) }).success, 'prompt quá dài phải bị từ chối');
  check(!flowTestGenerateSchema.safeParse({ ...base, kind: 'audio' }).success, 'loại lạ phải bị từ chối');
  check(!flowTestGenerateSchema.safeParse({ ...base, auto_confirm: 'yes' }).success, 'auto_confirm không phải boolean phải bị từ chối');
  check(!flowTestGenerateSchema.safeParse({ ...base, project_key: 'Chu Cho!' }).success, 'project_key sai định dạng phải bị từ chối');
  check(!flowTestGenerateSchema.safeParse({ ...base, project_key: '' }).success, 'thiếu project_key phải bị từ chối');
  check(!flowTestGenerateSchema.safeParse({ ...base, project_url: 'https://evil.example/project/1', project_key: undefined }).success,
    'gửi link project thay cho project_key phải bị từ chối');
  console.log('✓ Từ chối đúng các trường sai (thời lượng, tỉ lệ, prompt, project_key)');

  const ref = '8f3c2a10-1b2c-4d5e-8f90-a1b2c3d4e5f6.mp4';
  check(flowTestGenerateSchema.safeParse({ ...base, reference_ids: [ref] }).success, 'asset tham chiếu hợp lệ phải qua');
  check(!flowTestGenerateSchema.safeParse({ ...base, reference_ids: ['../etc/passwd'] }).success, 'asset có path phải bị từ chối');
  check(!flowTestGenerateSchema.safeParse({ ...base, reference_ids: [ref, ref, ref, ref, ref] }).success, 'quá 4 asset phải bị từ chối');
  console.log('✓ Kiểm tra asset tham chiếu');

  check(isValidJobId('fe0f3304-411e-4844-8772-88ba68762d2f'), 'UUID hợp lệ phải qua');
  check(!isValidJobId('../etc/passwd'), 'job id có path phải bị từ chối');
  console.log('✓ Kiểm tra mã job');

  check(isSafeFileName('flow_1a2b3c4d_job.mp4'), 'tên file thường phải qua');
  check(!isSafeFileName('../secret.txt'), 'path traversal phải bị chặn');
  check(!isSafeFileName('sub/file.mp4'), 'tên có thư mục phải bị chặn');
  check(!isSafeFileName('..'), '".." phải bị chặn');
  console.log('✓ Chặn path traversal khi phục vụ file');
}
