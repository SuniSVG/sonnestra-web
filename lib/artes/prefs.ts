/**
 * Tùy chọn bật/tắt Artes. Mặc định TẮT. Lưu trong localStorage (bộ nhớ cache của trình duyệt) để lần sau nhớ lại.
 * Module thuần: không đụng DOM khi import, nên kiểm thử được bằng Node.
 */
export const ARTES_PREF_KEY = 'sn-artes-enabled';
export const ARTES_PREF_EVENT = 'sn-artes-pref-change';
export const ARTES_DEFAULT_ENABLED = false;

/** Chỉ '1' mới là bật. Mọi giá trị khác (kể cả null, rác, phiên bản cũ) đều coi là tắt. */
export function parseArtesPref(raw: string | null | undefined): boolean {
  return raw === '1';
}

export function serializeArtesPref(on: boolean): string {
  return on ? '1' : '0';
}

export function readArtesPref(): boolean {
  if (typeof window === 'undefined') return ARTES_DEFAULT_ENABLED;
  try {
    return parseArtesPref(window.localStorage.getItem(ARTES_PREF_KEY));
  } catch {
    return ARTES_DEFAULT_ENABLED; // trình duyệt chặn localStorage: vẫn chạy với mặc định
  }
}

export function writeArtesPref(on: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ARTES_PREF_KEY, serializeArtesPref(on));
  } catch {
    /* không lưu được thì chỉ áp dụng cho phiên hiện tại */
  }
  window.dispatchEvent(new CustomEvent<boolean>(ARTES_PREF_EVENT, { detail: on }));
}
