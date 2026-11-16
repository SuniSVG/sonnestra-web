/**
 * Xác định định dạng ảnh tham chiếu phía trình duyệt.
 * Trình duyệt đôi khi báo `image/jpg` (không chuẩn) hoặc để trống `file.type` (ví dụ .webp trên một số máy Windows).
 * Khi đó đọc đuôi tệp. Server vẫn kiểm tra chữ ký file (magic bytes) nên không tin riêng phần này.
 */
export type ReferenceMime = 'image/png' | 'image/jpeg' | 'image/webp';

const EXT_TO_MIME: Record<string, ReferenceMime> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
};

export function referenceMimeOf(file: File): ReferenceMime | null {
  const type = (file.type || '').toLowerCase();
  if (type === 'image/jpg' || type === 'image/pjpeg') return 'image/jpeg';
  if (type === 'image/png' || type === 'image/jpeg' || type === 'image/webp') return type;
  if (type !== '') return null; // định dạng khác hẳn (HEIC, GIF...) thì từ chối
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  return EXT_TO_MIME[ext] ?? null;
}
