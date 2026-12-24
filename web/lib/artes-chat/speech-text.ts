/**
 * Chuyển câu trả lời markdown thành văn bản để đọc bằng VieNeu.
 * Bỏ ký hiệu markdown, thay khối code, bảng, công thức và liên kết bằng một cụm ngắn
 * để giọng đọc không đọc nguyên ký tự. Cắt tại ranh giới câu nếu quá dài.
 */
export function toSpeechText(markdown: string, maxChars = 1000): string {
  let s = markdown.replace(/\r\n/g, '\n');
  const notes: string[] = [];

  if (/```[\s\S]*?```/.test(s) || /~~~[\s\S]*?~~~/.test(s)) {
    s = s.replace(/(```|~~~)[\s\S]*?\1/g, ' Có đoạn mã, xem trên màn hình. ');
  }
  if (/^\s*\|.*\|\s*$/m.test(s)) {
    s = s.replace(/^\s*\|.*\|\s*$/gm, '');
    notes.push('Có bảng dữ liệu, xem trên màn hình.');
  }

  s = s
    .replace(/\$\$[\s\S]*?\$\$/g, ' công thức. ')
    .replace(/\$[^$\n]+\$/g, ' công thức ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/https?:\/\/\S+/g, ' liên kết ')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*>\s?/gm, '')
    .replace(/^\s*([-*+]|\d+[.)])\s+/gm, '')
    .replace(/\*\*|__|\*|_|~~/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (notes.length) s = [s, ...notes].filter(Boolean).join(' ');
  if (s.length <= maxChars) return s;

  const cut = s.slice(0, maxChars);
  const sentenceEnd = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? '), cut.lastIndexOf('! '));
  return sentenceEnd > maxChars * 0.5 ? cut.slice(0, sentenceEnd + 1) : cut.trimEnd();
}
