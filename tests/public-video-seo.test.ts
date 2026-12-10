import {
  buildThumbnailUrl,
  isoDuration,
  metaDescription,
  parseVideoSegment,
  toPublicVideo,
  videoPath,
  videoSlug,
  type PublicVideoRow,
} from '../lib/public-videos/contract.ts';
import { jsonLdString } from '../lib/seo/json-ld.ts';

export function runPublicVideoSeoTests() {
  console.log('\n--- Testing Public Video SEO ---');

  // Ảnh bìa: link công khai của Supabase Storage, null khi thiếu dữ liệu
  const thumb = buildThumbnailUrl('abc.jpg', 'https://x.supabase.co/');
  if (thumb !== 'https://x.supabase.co/storage/v1/object/public/public-video-thumbs/abc.jpg') throw new Error(`Link ảnh bìa sai: ${thumb}`);
  if (buildThumbnailUrl(null, 'https://x.supabase.co') !== null) throw new Error('Không có ảnh bìa phải trả về null');
  if (buildThumbnailUrl('a.jpg', undefined) !== null) throw new Error('Thiếu SUPABASE_URL phải trả về null');
  console.log('✓ Link ảnh bìa');

  // toPublicVideo vẫn chạy với chữ ký cũ (3 tham số) và thêm thumbnailUrl khi có
  const row: PublicVideoRow = {
    id: '00000000-0000-0000-0000-000000000001', title: 't', description: '', storage_key: 'a.mp4',
    duration_seconds: 65, like_count: 0, comment_count: 0, view_count: 0, created_at: '2026-12-01T00:00:00Z',
    thumbnail_path: 'p.jpg',
  };
  if (toPublicVideo(row, false, 'https://m.vn').thumbnailUrl !== null) throw new Error('Gọi kiểu cũ phải có thumbnailUrl null');
  if (!toPublicVideo(row, false, 'https://m.vn', 'https://x.supabase.co').thumbnailUrl?.endsWith('/p.jpg')) throw new Error('thumbnailUrl sai');
  console.log('✓ toPublicVideo tương thích ngược');

  // Thời lượng ISO 8601
  const cases: Array<[number | null, string | undefined]> = [[65, 'PT1M5S'], [5, 'PT5S'], [3600, 'PT1H'], [3725, 'PT1H2M5S'], [0, undefined], [null, undefined]];
  for (const [input, want] of cases) {
    if (isoDuration(input) !== want) throw new Error(`isoDuration(${input}) = ${isoDuration(input)}, cần ${want}`);
  }
  console.log('✓ Thời lượng ISO 8601');

  // Mô tả meta: gọn khoảng trắng, cắt ở ranh giới từ, có dấu …
  if (metaDescription('  a\n\nb  ') !== 'a b') throw new Error('metaDescription không gọn khoảng trắng');
  const long = metaDescription('từ '.repeat(100), 50);
  if (long.length > 50 || !long.endsWith('…') || long.includes('  ')) throw new Error(`metaDescription cắt sai: "${long}"`);
  console.log('✓ Mô tả meta');

  // JSON-LD không đóng được thẻ script
  const s = jsonLdString({ name: '</script><script>alert(1)</script>' });
  if (s.includes('</script>') || s.includes('<')) throw new Error('jsonLdString chưa thoát "<"');
  if (JSON.parse(s).name !== '</script><script>alert(1)</script>') throw new Error('jsonLdString làm sai nội dung');
  console.log('✓ JSON-LD an toàn');

  // Slug tiếng Việt
  const slugCases: Array<[string, string]> = [
    ['Mèo Con Phi Hành Gia Trong Trạm Vũ Trụ', 'meo-con-phi-hanh-gia-trong-tram-vu-tru'],
    ['Đồng hồ ĐẸP!!! 2026', 'dong-ho-dep-2026'],
    ['  --Áo Lông & Phụ Kiện--  ', 'ao-long-phu-kien'],
    ['日本語', ''],
  ];
  for (const [input, want] of slugCases) {
    if (videoSlug(input) !== want) throw new Error(`videoSlug("${input}") = "${videoSlug(input)}", cần "${want}"`);
  }
  const longSlug = videoSlug('rồng vàng bay giữa núi non và hoa anh đào '.repeat(5));
  if (longSlug.length > 70 || longSlug.endsWith('-')) throw new Error(`Slug dài cắt sai: ${longSlug}`);
  console.log('✓ Slug tiếng Việt');

  // Đường dẫn và đọc ngược mã video
  const id = '3f2a1b4c-5d6e-4f70-8a9b-0c1d2e3f4a5b';
  if (videoPath({ id, title: 'Mèo con' }) !== `/videos/meo-con-${id}`) throw new Error('videoPath sai');
  if (videoPath({ id, title: '日本語' }) !== `/videos/${id}`) throw new Error('videoPath không slug phải chỉ có UUID');
  const segCases: Array<[string, string | null]> = [
    [id, id],
    [`meo-con-${id}`, id],
    [`meo-con-${id.toUpperCase()}`, id],
    [`meocon${id}`, null],
    ['meo-con', null],
    [`${id}-x`, null],
    ['%E0%A4%A', null],
  ];
  for (const [input, want] of segCases) {
    if (parseVideoSegment(input) !== want) throw new Error(`parseVideoSegment("${input}") = ${parseVideoSegment(input)}, cần ${want}`);
  }
  console.log('✓ Đường dẫn video có slug, link cũ vẫn đọc được');
}
