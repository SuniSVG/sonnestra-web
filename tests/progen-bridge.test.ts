import { progenGenerateSchema, isSafeFileName, isValidJobId } from '../lib/progen/validate.ts';
import { check } from './assert.ts';
import { estimateCredit } from '../lib/progen/credit.ts';
import { bridgeBaseUrl } from '../lib/progen/config.ts';

const base = {
  kind: 'video',
  prompt: 'Cảnh biển hoàng hôn',
  model: 'veo-3.1-lite',
  ratio: '9:16',
  duration: 8,
  auto_confirm: false,
};

export function runProgenTests() {
  console.log('\n--- Test Flow bridge (/progen) ---');

  check(progenGenerateSchema.safeParse(base).success, 'video hợp lệ phải qua');
  check(progenGenerateSchema.safeParse({ ...base, kind: 'image', ratio: '1:1', duration: undefined, count: 2 }).success,
    'ảnh hợp lệ phải qua');
  console.log('✓ Chấp nhận yêu cầu video và ảnh hợp lệ');

  check(!progenGenerateSchema.safeParse({ ...base, duration: 5 }).success, 'thời lượng 5 phải bị từ chối');
  check(!progenGenerateSchema.safeParse({ ...base, ratio: '1:1' }).success, 'video 1:1 phải bị từ chối');
  check(!progenGenerateSchema.safeParse({ ...base, prompt: '   ' }).success, 'prompt rỗng phải bị từ chối');
  check(!progenGenerateSchema.safeParse({ ...base, prompt: 'a'.repeat(2001) }).success, 'prompt quá dài phải bị từ chối');
  check(!progenGenerateSchema.safeParse({ ...base, kind: 'audio' }).success, 'loại lạ phải bị từ chối');
  check(!progenGenerateSchema.safeParse({ ...base, auto_confirm: 'yes' }).success, 'auto_confirm không phải boolean phải bị từ chối');
  console.log('✓ Từ chối đúng các trường sai (thời lượng, tỉ lệ, prompt)');

  const ref = '8f3c2a10-1b2c-4d5e-8f90-a1b2c3d4e5f6.mp4';
  check(progenGenerateSchema.safeParse({ ...base, reference_ids: [ref] }).success, 'asset tham chiếu hợp lệ phải qua');
  check(!progenGenerateSchema.safeParse({ ...base, reference_ids: ['../etc/passwd'] }).success, 'asset có path phải bị từ chối');
  check(!progenGenerateSchema.safeParse({ ...base, reference_ids: [ref, ref, ref, ref, ref] }).success, 'quá 4 asset phải bị từ chối');
  console.log('✓ Kiểm tra asset tham chiếu');

  check(isValidJobId('fe0f3304-411e-4844-8772-88ba68762d2f'), 'UUID hợp lệ phải qua');
  check(!isValidJobId('../etc/passwd'), 'job id có path phải bị từ chối');
  console.log('✓ Kiểm tra mã job');

  check(isSafeFileName('flow_1a2b3c4d_job.mp4'), 'tên file thường phải qua');
  check(!isSafeFileName('../secret.txt'), 'path traversal phải bị chặn');
  check(!isSafeFileName('sub/file.mp4'), 'tên có thư mục phải bị chặn');
  check(!isSafeFileName('..'), '".." phải bị chặn');
  console.log('✓ Chặn path traversal khi phục vụ file');

  check(estimateCredit('omni-flash', 8) === 40, 'Omni 8 giây phải tốn 40 credit');
  check(estimateCredit('veo-3.1-lite', 8) === 16, 'Veo Lite 8 giây phải tốn 16 credit');
  check(estimateCredit('veo-3.1-fast', 8) === null, 'Veo Fast đã bỏ, không còn đơn giá');
  check(estimateCredit('veo-3.1-quality', 8) === null, 'Veo Quality đã bỏ, không còn đơn giá');
  check(!progenGenerateSchema.safeParse({ ...base, model: 'veo-3.1-fast' }).success, 'server phải từ chối model đã bỏ');
  check(!progenGenerateSchema.safeParse({ ...base, model: 'veo-3.1-quality' }).success, 'server phải từ chối model đã bỏ');
  check(progenGenerateSchema.safeParse({ ...base, model: 'omni-flash' }).success, 'Artes 1.0 phải được chấp nhận');
  check(estimateCredit('nano-banana-pro', 8) === null, 'model ảnh chưa có đơn giá phải trả về null');
  check(estimateCredit('omni-flash', 0) === null, 'thời lượng 0 phải trả về null');
  console.log('✓ Tính credit đúng theo model và thời lượng');

  // Quy tắc URL bridge: production bắt buộc https (trừ localhost).
  const env = process.env as Record<string, string | undefined>;
  const saved = { url: env.PROGEN_BRIDGE_URL, node: env.NODE_ENV };
  try {
    env.NODE_ENV = 'production';
    env.PROGEN_BRIDGE_URL = 'http://progen.example.com';
    check(bridgeBaseUrl() === null, 'production không được dùng http từ xa');
    env.PROGEN_BRIDGE_URL = 'https://mcp.example.com/';
    check(bridgeBaseUrl() === 'https://mcp.example.com', 'https phải được chấp nhận và bỏ dấu / cuối');
    env.PROGEN_BRIDGE_URL = 'http://127.0.0.1:3100';
    check(bridgeBaseUrl() === 'http://127.0.0.1:3100', 'localhost được phép dùng http');
  } finally {
    env.NODE_ENV = saved.node;
    if (saved.url === undefined) delete env.PROGEN_BRIDGE_URL; else env.PROGEN_BRIDGE_URL = saved.url;
  }
  console.log('✓ Bắt buộc https cho bridge khi production');
}
