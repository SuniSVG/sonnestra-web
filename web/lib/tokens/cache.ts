import type { TokenBreakdown } from './types';
import { isTokenBreakdown } from './types';

/**
 * Bộ nhớ tạm số dư token trên trình duyệt, khóa theo người dùng.
 * Mục đích: hiện số dư ngay khi tải trang, rồi thay bằng số mới từ máy chủ.
 * Không bao giờ hiện số của người khác: snapshot chỉ được đọc khi userId khớp.
 */

const KEY = 'sonnestra:token-snapshot:v1';
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

interface Snapshot {
  userId: string;
  savedAt: number;
  data: TokenBreakdown;
}

function storage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null; // trình duyệt chặn lưu trữ (chế độ riêng tư, cookie bị tắt)
  }
}

export function readTokenSnapshot(userId: string): TokenBreakdown | null {
  const ls = storage();
  if (!ls) return null;
  try {
    const raw = ls.getItem(KEY);
    if (!raw) return null;
    const snap = JSON.parse(raw) as Partial<Snapshot>;
    if (
      !snap ||
      snap.userId !== userId ||
      typeof snap.savedAt !== 'number' ||
      Date.now() - snap.savedAt > MAX_AGE_MS ||
      !isTokenBreakdown(snap.data)
    ) {
      return null;
    }
    return snap.data;
  } catch {
    ls.removeItem(KEY); // dữ liệu hỏng: bỏ đi, không để lỗi lan ra giao diện
    return null;
  }
}

export function writeTokenSnapshot(userId: string, data: TokenBreakdown): void {
  const ls = storage();
  if (!ls) return;
  try {
    const snap: Snapshot = { userId, savedAt: Date.now(), data };
    ls.setItem(KEY, JSON.stringify(snap));
  } catch {
    // hết dung lượng hoặc bị chặn: bỏ qua, giao diện vẫn đúng nhờ dữ liệu từ máy chủ
  }
}

export function clearTokenSnapshot(): void {
  const ls = storage();
  try {
    ls?.removeItem(KEY);
  } catch {
    // bỏ qua
  }
}
