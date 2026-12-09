/**
 * Các câu Artes tự nói khi bay quanh màn hình. Dùng danh sách cố định, không gọi model,
 * nên không tốn Space và không ảnh hưởng hội thoại.
 */
export const CHATTER_LINES = [
  'Bạn cần mình giúp gì không?',
  'Bấm Gọi Artes là mình bay về ngay nha!',
  'Kéo mình sang chỗ khác cũng được đó.',
  'Hôm nay bạn muốn tạo video gì nào?',
  'Nhờ mình dẫn tới trang nào đó, mình chỉ đường cho!',
  'Mình đang đi dạo một chút, bạn cứ làm việc nhé.',
  'Nhớ lưu lại video ưng ý nha!',
];

export const GRAB_LINES = ['Ơ, bạn bắt được mình rồi!', 'Nhẹ tay thôi nha!', 'Đưa mình tới đâu đây?'];
export const DROP_LINES = ['Mình ở đây rồi!', 'Ồ, chỗ này cũng đẹp đó.'];

/** Chọn câu ngẫu nhiên, không lặp lại câu vừa nói. */
export function pickLine(lines: string[], rand: () => number, last?: string): string {
  const pool = lines.length > 1 && last ? lines.filter((l) => l !== last) : lines;
  return pool[Math.floor(rand() * pool.length) % pool.length];
}
