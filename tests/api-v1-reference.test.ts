import { check } from './assert.ts';
import { sniffReferenceImage, extForReferenceMime, REFERENCE_UPLOAD_MAX_BYTES } from '../lib/api-v1/reference-image.ts';

export function runApiReferenceTests() {
  console.log('\n🖼  Test ảnh tham chiếu API (/api/v1/uploads/reference)');
  console.log('  • nhận đúng định dạng theo chữ ký file');
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
  check(sniffReferenceImage(png) === 'image/png', 'PNG nhận đúng');
  check(sniffReferenceImage(jpg) === 'image/jpeg', 'JPEG nhận đúng');
  check(sniffReferenceImage(webp) === 'image/webp', 'WebP nhận đúng');
  check(extForReferenceMime('image/jpeg') === 'jpg', 'đuôi JPEG là jpg');

  console.log('  • từ chối tệp không phải ảnh dù đổi đuôi hoặc Content-Type');
  const fakePng = new TextEncoder().encode('<html>không phải ảnh</html>');
  check(sniffReferenceImage(fakePng) === null, 'HTML bị từ chối');
  check(sniffReferenceImage(new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x41, 0x56, 0x49, 0x20])) === null, 'RIFF không phải WebP bị từ chối (AVI)');
  check(sniffReferenceImage(new Uint8Array(0)) === null, 'tệp rỗng bị từ chối');

  console.log('  • giới hạn kích thước 4 MB');
  check(REFERENCE_UPLOAD_MAX_BYTES === 4 * 1024 * 1024, 'giới hạn là 4 MB');
}
