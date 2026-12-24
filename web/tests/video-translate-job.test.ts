import { check } from './assert.ts';
import { laneOf, laneLimit, TRANSLATE_KIND } from '../lib/jobs/lane.ts';
import { VIDEO_TRANSLATE_INPUT_RE } from '../lib/validations/api.ts';
import { videoTranslateCreditCost, videoTranslateProviderLabel } from '../config/pricing.ts';

export function runVideoTranslateJobTests() {
  console.log('\n--- Testing video_translate job (làn, đường dẫn, giá) ---');

  check(TRANSLATE_KIND === 'video_translate', 'Tên loại job phải khớp VPS');
  check(laneOf('video_translate') === 'video_translate', 'Job dịch video thuộc làn riêng');
  check(laneOf('minimal_ads') === 'minimal_ads' && laneOf('video') === null, 'Làn Minimal Ads không đổi');
  check(laneLimit('video_translate', {}) === 1, 'Làn dịch video chỉ 1 job cùng lúc');
  console.log('✓ Làn dịch video khớp với VPS');

  check(VIDEO_TRANSLATE_INPUT_RE.test('admin/clip-01.mp4'), 'Đường dẫn hợp lệ phải được nhận');
  check(VIDEO_TRANSLATE_INPUT_RE.test('ab12/Video_final.MOV'), 'Đuôi viết hoa vẫn được nhận');
  check(!VIDEO_TRANSLATE_INPUT_RE.test('../etc/x.mp4'), 'Chặn traversal "../"');
  check(!VIDEO_TRANSLATE_INPUT_RE.test('a/../../x.mp4'), 'Chặn ".." lồng nhau');
  check(!VIDEO_TRANSLATE_INPUT_RE.test('/etc/x.mp4'), 'Chặn đường dẫn tuyệt đối');
  check(!VIDEO_TRANSLATE_INPUT_RE.test('admin/.hidden.mp4'), 'Chặn tệp ẩn');
  check(!VIDEO_TRANSLATE_INPUT_RE.test('admin/clip.exe'), 'Chặn đuôi không phải video');
  check(!VIDEO_TRANSLATE_INPUT_RE.test('clip.mp4'), 'Phải có thư mục cấp 1');
  console.log('✓ Kiểm tra đường dẫn đầu vào đúng');

  check(videoTranslateCreditCost() === 1, 'Giá tạm 1 token');
  check(videoTranslateProviderLabel() === 'qwen3-asr+qwen3.5-omni', 'Nhãn nhà cung cấp đúng');
  console.log('✓ Giá và nhãn đúng');
}
