/**
 * Dấu nguồn gốc vô hình (zero-width) để truy vết bản sao nội dung.
 * Chỉ mang thông tin bản quyền/nguồn, KHÔNG chứa chỉ dẫn nào cho AI hay bot.
 * Lưu ý: đây là công cụ truy vết, không phải cơ chế chống sao chép tuyệt đối.
 */
import { BRAND } from '@/config/brand';

const ZERO = '\u200B'; // bit 0
const ONE = '\u200C'; // bit 1
const SEP = '\u2060'; // word joiner, đánh dấu ranh giới

const PAYLOAD = `(c) ${new Date().getFullYear()} ${BRAND.companyName} | ${BRAND.domain}`;

function encode(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let out = SEP;
  for (const b of bytes) {
    for (let i = 7; i >= 0; i--) out += (b >> i) & 1 ? ONE : ZERO;
  }
  return out + SEP;
}

/** Chuỗi vô hình gắn vào cuối dòng bản quyền. */
export const PROVENANCE_MARK = encode(PAYLOAD);
