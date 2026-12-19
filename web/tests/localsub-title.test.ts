import { check } from './assert.ts';
import { fallbackTitle, generateTitle, parseTitleReply, sanitizeFileBase } from '../lib/localsub/qwen/title.ts';

export async function runLocalsubTitleTests() {
  console.log('\n--- Testing LocalSub tiêu đề và tên file tự động ---');
  check(sanitizeFileBase('  Bài: học/tiếng*Việt?  ') === 'Bài học tiếng Việt', 'Bỏ ký tự cấm và gọn khoảng trắng');
  check(sanitizeFileBase('...') === 'video', 'Tên rỗng dùng video');
  check(fallbackTitle('My clip.final.mp4').fileName === 'My clip.final', 'Dự phòng lấy tên gốc bỏ đuôi');
  const r = parseTitleReply('<think>x</think>{"title":"Tiêu đề: đẹp","file_name":"Tên/file"}');
  check(r.title === 'Tiêu đề đẹp' && r.fileName === 'Tên file', 'Đọc JSON trong khối suy luận');
  let threw = false;
  try { parseTitleReply('{"title":"  ","file_name":"x"}'); } catch { threw = true; }
  check(threw, 'Tiêu đề rỗng phải bị từ chối');
  let calls = 0;
  const ok = await generateTitle({
    originalName: 'clip.mp4', lines: ['xin chào'], targetCode: 'vi',
    translate: async () => (++calls < 2 ? 'hỏng' : '{"title":"Chào","file_name":"Chao"}'),
  });
  check(calls === 2 && ok.title === 'Chào', 'Thử lại khi JSON hỏng rồi dùng kết quả đúng');
  const fb = await generateTitle({
    originalName: 'clip.mp4', lines: ['x'], targetCode: 'vi',
    translate: async () => { throw new Error('503'); },
  });
  check(fb.fileName === 'clip', 'Model lỗi thì rơi về tên file gốc, không ném lỗi');
  console.log('✓ Tiêu đề và tên file tự động đúng, có dự phòng');
}
