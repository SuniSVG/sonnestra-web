import {
  buildPublicVideoUrl,
  commentAuthorName,
  commentBodySchema,
  formatDuration,
  toPublicVideo,
  uuidSchema,
  COMMENT_MAX_LENGTH,
} from '../lib/public-videos/contract.ts';

export function runPublicVideosTests() {
  console.log('\n--- Testing Public Videos (tab /videos) ---');

  // Link VPS đầy đủ, không có chữ ký, đúng tiền tố /public/
  const url = buildPublicVideoUrl('intro-2026.mp4', 'https://media.ten-mien.com/');
  if (url !== 'https://media.ten-mien.com/public/intro-2026.mp4') throw new Error(`Link công khai sai: ${url}`);
  if (url?.includes('md5') || url?.includes('expires')) throw new Error('Link công khai không được có chữ ký');
  if (buildPublicVideoUrl('a.mp4', undefined) !== null) throw new Error('Thiếu MEDIA_BASE_URL phải trả về null');
  console.log('✓ Link video công khai đầy đủ, không chữ ký');

  // Thời lượng hiển thị
  if (formatDuration(65) !== '1:05') throw new Error('formatDuration 65s sai');
  if (formatDuration(3723) !== '1:02:03') throw new Error('formatDuration giờ sai');
  if (formatDuration(null) !== '') throw new Error('formatDuration null phải rỗng');
  console.log('✓ Thời lượng định dạng đúng');

  // Chuyển dòng DB sang dạng trả về: không lộ khóa lưu trữ nội bộ, có cờ liked
  const row = {
    id: '11111111-1111-4111-8111-111111111111',
    title: 'Demo',
    description: '',
    storage_key: 'demo.webm',
    duration_seconds: 12,
    like_count: 3,
    comment_count: 1,
    view_count: 42,
    created_at: '2026-12-01T00:00:00Z',
  };
  const shaped = toPublicVideo(row, true, 'https://media.ten-mien.com');
  if (shaped.url !== 'https://media.ten-mien.com/public/demo.webm') throw new Error('toPublicVideo sai url');
  if (shaped.liked !== true || shaped.likeCount !== 3) throw new Error('toPublicVideo sai liked/likeCount');
  if (shaped.viewCount !== 42) throw new Error('toPublicVideo sai viewCount');
  if ('storage_key' in (shaped as unknown as Record<string, unknown>)) throw new Error('Không được lộ storage_key');
  console.log('✓ Dữ liệu trả về đúng dạng, không lộ khóa nội bộ');

  // Bình luận: cắt khoảng trắng, từ chối rỗng và quá dài
  const ok = commentBodySchema.safeParse({ body: '  Hay quá  ' });
  if (!ok.success || ok.data.body !== 'Hay quá') throw new Error('Bình luận hợp lệ không qua được kiểm tra');
  if (commentBodySchema.safeParse({ body: '   ' }).success) throw new Error('Bình luận toàn khoảng trắng phải bị từ chối');
  if (commentBodySchema.safeParse({ body: 'x'.repeat(COMMENT_MAX_LENGTH + 1) }).success) throw new Error('Bình luận quá dài phải bị từ chối');
  console.log('✓ Kiểm tra độ dài bình luận đúng');

  // Id video phải là UUID
  if (uuidSchema.safeParse('../../etc/passwd').success) throw new Error('Id không phải UUID phải bị từ chối');
  if (!uuidSchema.safeParse('11111111-1111-4111-8111-111111111111').success) throw new Error('UUID hợp lệ bị từ chối');
  console.log('✓ Kiểm tra mã video là UUID');

  // Tên hiển thị: không bao giờ là email, có giá trị mặc định
  if (commentAuthorName(null) !== 'Người dùng') throw new Error('Tên mặc định sai');
  if (commentAuthorName('  An  ') !== 'An') throw new Error('Tên hiển thị chưa được cắt khoảng trắng');
  console.log('✓ Tên người bình luận an toàn');
}
