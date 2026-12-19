/**
 * Kiểm tra ảnh tham chiếu theo chữ ký file (magic bytes), không tin Content-Type do client gửi.
 * Không import gì nên test chạy được độc lập.
 */

export const REFERENCE_UPLOAD_MAX_BYTES = 4 * 1024 * 1024; // dưới giới hạn body của Netlify function

export type ReferenceMime = 'image/png' | 'image/jpeg' | 'image/webp';

const EXT: Record<ReferenceMime, 'png' | 'jpg' | 'webp'> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

export function extForReferenceMime(mime: ReferenceMime): 'png' | 'jpg' | 'webp' {
  return EXT[mime];
}

/** Trả về MIME thật theo nội dung file, hoặc null nếu không phải PNG / JPEG / WebP. */
export function sniffReferenceImage(bytes: Uint8Array): ReferenceMime | null {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return 'image/png';
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}
