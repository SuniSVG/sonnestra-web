/**
 * Bộ đếm token tự viết, không phụ thuộc tokenizer của bất kỳ mô hình nào.
 * Đây là ƯỚC TÍNH theo quy tắc sau, dùng để theo dõi mức sử dụng, không phải số token chính xác của model:
 *  - Chữ Latin/Việt và chữ số: mỗi ~4 ký tự tính 1 token (mỗi từ tối thiểu 1 token).
 *  - Chữ Hán, Kana, Hangul: mỗi ký tự tính 1 token.
 *  - Dấu câu và ký hiệu: mỗi ký tự tính 1 token.
 *  - Khoảng trắng không được tính, chỉ dùng để ngắt từ.
 */

const WORD_OR_SYMBOL = /[\p{L}\p{M}\p{N}]+|\S/gu;
const CJK_CHAR = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

function countPiece(piece: string): number {
  // Ký hiệu đứng riêng (không phải chữ hay số)
  if (!/[\p{L}\p{M}\p{N}]/u.test(piece)) return 1;

  let total = 0;
  let latinRun = 0;
  for (const ch of piece) {
    if (CJK_CHAR.test(ch)) {
      if (latinRun > 0) {
        total += Math.ceil(latinRun / 4);
        latinRun = 0;
      }
      total += 1;
    } else {
      latinRun += 1;
    }
  }
  if (latinRun > 0) total += Math.ceil(latinRun / 4);
  return total;
}

/** Số token ước tính của một đoạn văn bản. */
export function estimateTokens(text: string): number {
  if (!text) return 0;
  let total = 0;
  for (const piece of text.match(WORD_OR_SYMBOL) ?? []) {
    total += countPiece(piece);
  }
  return total;
}
