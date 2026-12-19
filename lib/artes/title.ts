/** Tiêu đề tự động từ tin đầu tiên: gọn, một dòng, tối đa 60 ký tự. */
export function deriveTitle(message: string, max = 60): string {
  const oneLine = message.replace(/\s+/g, ' ').trim();
  if (!oneLine) return 'Cuộc trò chuyện mới';
  return oneLine.length > max ? `${oneLine.slice(0, max - 1).trimEnd()}…` : oneLine;
}

/** Cắt câu trả lời thành đoạn nhỏ để gửi dần (hiệu ứng gõ ở trình duyệt). */
export function splitChunks(text: string, size = 48): string[] {
  const out: string[] = [];
  for (let i = 0; i < text.length; i += size) out.push(text.slice(i, i + size));
  return out;
}
