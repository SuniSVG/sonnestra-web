/**
 * Đoán câu trả lời bị cắt giữa chừng. Space không báo lý do dừng, nên dùng dấu hiệu từ nội dung:
 * đủ dài và kết thúc giữa câu, hoặc còn khối code chưa đóng.
 */
export const ARTES_MAX_AUTO_CONTINUE = 2;
const MIN_LENGTH = 600;

export function looksTruncated(text: string): boolean {
  const t = text.trimEnd();
  if (t.length < MIN_LENGTH) return false;
  const fences = (t.match(/```/g) ?? []).length;
  if (fences % 2 === 1) return true;
  return !/[.!?…。！？”"'»)\]*`:;|]$/.test(t);
}
