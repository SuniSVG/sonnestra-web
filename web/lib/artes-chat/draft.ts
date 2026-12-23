/**
 * Lưu nháp tin nhắn theo từng cuộc trò chuyện, để không mất nội dung khi chuyển hội thoại
 * hoặc tải lại trang. Chỉ lưu trên trình duyệt của người dùng (localStorage). Không gửi lên server.
 * Hàm thuần: nhận storage làm tham số để test được mà không cần trình duyệt.
 */
export interface DraftStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const PREFIX = 'artes:draft:';
/** Tránh nháp quá lớn làm đầy bộ nhớ trình duyệt. */
export const MAX_DRAFT_CHARS = 8000;

/** Khóa nháp: 'new' cho cuộc trò chuyện chưa có id. */
export function draftKey(conversationId: string | null | undefined): string {
  return `${PREFIX}${conversationId ?? 'new'}`;
}

export function loadDraft(storage: DraftStorage | null, key: string): string {
  if (!storage) return '';
  try {
    return (storage.getItem(key) ?? '').slice(0, MAX_DRAFT_CHARS);
  } catch {
    return ''; // trình duyệt chặn storage (chế độ riêng tư): coi như không có nháp
  }
}

export function saveDraft(storage: DraftStorage | null, key: string, text: string): void {
  if (!storage) return;
  try {
    if (text.trim().length === 0) storage.removeItem(key);
    else storage.setItem(key, text.slice(0, MAX_DRAFT_CHARS));
  } catch {
    // Đầy bộ nhớ hoặc bị chặn: bỏ qua, nội dung vẫn còn trong ô nhập.
  }
}

export function clearDraft(storage: DraftStorage | null, key: string): void {
  if (!storage) return;
  try {
    storage.removeItem(key);
  } catch {
    // bỏ qua
  }
}
