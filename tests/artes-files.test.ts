import { check } from './assert.ts';
import { buildEditPrompt, downloadName, extractFiles } from '../lib/artes-chat/files.ts';

const CFG = ['/** @type {import("next").NextConfig} */', 'const nextConfig = {};', '', 'export default nextConfig;'].join('\n');

export async function runArtesFilesTests() {
  console.log('  • nhận diện file trong câu trả lời');

  {
    const md = `Đây là cấu hình:\n\n**next.config.mjs**\n\n\`\`\`js\n${CFG}\n\`\`\`\n`;
    const f = extractFiles(md);
    check(f.length === 1 && f[0].name === 'next.config.mjs', 'tên file in đậm ngay trên khối code');
    check(f[0].language === 'js' && f[0].content === CFG, 'giữ đúng ngôn ngữ và nội dung');
  }
  {
    const md = '5. tailwind.config.ts\n```ts\nexport default {};\n```';
    check(extractFiles(md)[0]?.name === 'tailwind.config.ts', 'tên file đánh số kiểu danh sách');
  }
  {
    const md = '```ts title="src/app/page.tsx"\nexport default function P() {}\n```';
    const f = extractFiles(md);
    check(f[0]?.name === 'src/app/page.tsx' && f[0].language === 'ts', 'tên file trong info string');
  }
  {
    const md = 'Đoạn này chỉ là ví dụ:\n```bash\nnpm install\n```';
    check(extractFiles(md).length === 0, 'khối code không có tên file thì không phải file');
  }
  {
    const md = 'Hãy chạy lệnh sau để tiếp tục.\n```sh\nnpm run dev\n```';
    check(extractFiles(md).length === 0, 'câu văn trước khối code không bị nhận là tên file');
  }
  check(downloadName('src/app/page.tsx') === 'page.tsx' && downloadName('a.ts') === 'a.ts', 'tên tải xuống bỏ thư mục');

  {
    const p = buildEditPrompt({ name: 'next.config.mjs', language: 'js', content: CFG }, 'bật reactStrictMode');
    check(!!p && p.includes('Yêu cầu: bật reactStrictMode') && p.includes(CFG), 'yêu cầu sửa có nội dung file hiện tại');
    check(buildEditPrompt({ name: 'a.ts', language: 'ts', content: 'x' }, '   ') === null, 'không gửi yêu cầu rỗng');
    const big = { name: 'big.ts', language: 'ts', content: 'x'.repeat(9000) };
    check(buildEditPrompt(big, 'sửa') === null, 'file quá dài thì không tạo yêu cầu');
  }
}
