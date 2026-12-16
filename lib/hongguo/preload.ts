import { preconnect, preload } from 'react-dom';
import type { HongguoItem } from './store';

/**
 * Tải trước ảnh bìa của các phim hiển thị đầu tiên (phần trên màn hình).
 * preconnect mở kết nối tới máy chủ ảnh sớm; preload đẩy ảnh vào hàng đợi với độ ưu tiên cao.
 * Chỉ dùng cho ảnh https, bỏ qua giá trị rỗng hoặc sai định dạng.
 */
export function primeCovers(items: Pick<HongguoItem, 'cover'>[], count = 6): void {
  const covers = items
    .map((i) => i.cover)
    .filter((c): c is string => typeof c === 'string' && c.startsWith('https://'));

  const origins = new Set<string>();
  for (const c of covers.slice(0, 12)) {
    try {
      origins.add(new URL(c).origin);
    } catch {
      // URL sai thì bỏ qua
    }
  }
  for (const origin of origins) preconnect(origin);

  for (const c of covers.slice(0, count)) {
    preload(c, { as: 'image', fetchPriority: 'high', referrerPolicy: 'no-referrer' });
  }
}
