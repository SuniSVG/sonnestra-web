import { buildPayload, extractVideoUrl } from '../lib/free-video/payload.ts';
import { vietnamDayStart } from '../lib/free-video/day.ts';
import { FREE_VIDEO } from '../config/free-video.ts';

export function runFreeVideoTests() {
  console.log('\n--- 5. Testing Free Video Helpers ---');

  // Ngày tính theo giờ Việt Nam (UTC+7)
  const expected = '2026-11-11T17:00:00.000Z'; // 00:00 ngày 12/11 giờ VN
  if (vietnamDayStart(new Date('2026-11-12T03:00:00Z')) !== expected) throw new Error('Ngày VN giữa ngày sai');
  if (vietnamDayStart(new Date('2026-11-11T17:30:00Z')) !== expected) throw new Error('Ngày VN đầu ngày sai');
  if (vietnamDayStart(new Date('2026-11-11T16:59:59Z')) !== '2026-11-10T17:00:00.000Z') throw new Error('Ngày VN cuối ngày trước sai');
  console.log('✓ Hạn mức ngày được tính theo giờ Việt Nam');

  // Payload dùng đúng độ dài 5 giây và seed truyền vào
  const payload = buildPayload('hello', null, 42);
  if (payload.length !== 10) throw new Error('Payload phải có 10 tham số');
  if (payload[4] !== FREE_VIDEO.durationSeconds || payload[5] !== 42) throw new Error('Payload sai thời lượng hoặc seed');
  console.log('✓ Payload đúng thứ tự tham số');

  // Trích URL video từ nhiều dạng kết quả Gradio
  const space = 'https://x.hf.space';
  if (extractVideoUrl({ url: 'https://a/b.mp4' }, space) !== 'https://a/b.mp4') throw new Error('Không lấy được url');
  if (extractVideoUrl({ path: '/tmp/v.mp4' }, space) !== `${space}/gradio_api/file=/tmp/v.mp4`) throw new Error('Không ghép được path');
  if (extractVideoUrl([{ video: { path: '/tmp/v.mp4' } }], space) !== `${space}/gradio_api/file=/tmp/v.mp4`) throw new Error('Không đọc được object video');
  if (extractVideoUrl(['/tmp/v.mp4'], space) !== `${space}/gradio_api/file=/tmp/v.mp4`) throw new Error('Không đọc được chuỗi đường dẫn');
  if (extractVideoUrl({ foo: 1 }, space) !== null) throw new Error('Kết quả không phải video phải trả null');
  console.log('✓ Đọc được URL video từ kết quả Gradio');
}
