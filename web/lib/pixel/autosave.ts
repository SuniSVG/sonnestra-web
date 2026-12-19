/**
 * Bản nháp tự động của Pixel Forge, lưu trong localStorage của trình duyệt người dùng.
 * Chỉ là tiện ích cho phiên kế tiếp trên cùng máy: không đồng bộ, không chia sẻ giữa người xem.
 * Mọi thao tác đều được bọc try/catch vì trình duyệt có thể chặn lưu trữ hoặc hết dung lượng.
 */
import { parseProject, serializeProject } from './project';
import type { PixelDocument } from './types';

export const DRAFT_KEY = 'sonnestra_pixel_draft_v1';
/** Giới hạn ký tự của bản nháp, đủ cho vài chục khung 64×64 và thấp hơn hạn ngạch localStorage phổ biến (5 MB). */
export const DRAFT_MAX_CHARS = 4_000_000;

export type DraftSaveResult = 'saved' | 'skipped' | 'failed';

export function saveDraft(doc: PixelDocument): DraftSaveResult {
  try {
    const json = JSON.stringify(serializeProject(doc));
    if (json.length > DRAFT_MAX_CHARS) return 'skipped';
    window.localStorage.setItem(DRAFT_KEY, json);
    return 'saved';
  } catch {
    return 'failed';
  }
}

export function loadDraft(): PixelDocument | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    return parseProject(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function clearDraft(): void {
  try {
    window.localStorage.removeItem(DRAFT_KEY);
  } catch {
    /* trình duyệt chặn lưu trữ: không có gì để xóa */
  }
}
