import { buildImagePayload, extractImageUrl } from '../lib/free-image/payload.ts';
import { FREE_IMAGE } from '../config/free-image.ts';

export function runFreeImageTests() {
  console.log('\n--- 6. Testing Free Image Helpers ---');

  // Payload đúng thứ tự tham số: prompt, width, height, steps, seed, randomize
  const payload = buildImagePayload('hello', 42);
  if (payload.length !== 6) throw new Error('Payload ảnh phải có 6 tham số');
  if (payload[0] !== 'hello') throw new Error('Payload ảnh sai prompt');
  if (payload[1] !== FREE_IMAGE.width || payload[2] !== FREE_IMAGE.height) throw new Error('Payload ảnh sai kích thước');
  if (payload[3] !== FREE_IMAGE.steps || payload[4] !== 42 || payload[5] !== true) throw new Error('Payload ảnh sai steps/seed');
  console.log('✓ Payload ảnh đúng thứ tự tham số');

  // Trích URL ảnh từ nhiều dạng kết quả Gradio
  const space = 'https://x.hf.space';
  if (extractImageUrl({ url: 'https://a/b.webp' }, space) !== 'https://a/b.webp') throw new Error('Không lấy được url ảnh');
  if (extractImageUrl({ path: '/tmp/x.webp' }, space) !== `${space}/gradio_api/file=/tmp/x.webp`) throw new Error('Không ghép được path ảnh');
  if (extractImageUrl(['/tmp/x.png', 42], space) !== `${space}/gradio_api/file=/tmp/x.png`) throw new Error('Không đọc được chuỗi đường dẫn ảnh');
  if (extractImageUrl([{ image: { path: '/tmp/y.jpg' } }, 42], space) !== `${space}/gradio_api/file=/tmp/y.jpg`) throw new Error('Không đọc được object ảnh lồng nhau');
  if (extractImageUrl([42, 'abc'], space) !== null) throw new Error('Kết quả không có ảnh phải trả null');
  console.log('✓ Đọc được URL ảnh từ kết quả Gradio');
}
