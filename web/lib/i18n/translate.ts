import { en, vi, zh, type MessageKey } from './messages';
import type { Locale } from './config';

/**
 * Dịch một khóa. Thứ tự dự phòng: bản của ngôn ngữ đang dùng → tiếng Anh → tiếng Việt.
 * Tiếng Trung chỉ có bộ khóa giao diện chung, các khóa còn lại rơi về tiếng Anh.
 * Thay {ten} bằng tham số.
 */
export function translate(locale: Locale, key: MessageKey, vars?: Record<string, string | number>): string {
  const table: Partial<Record<MessageKey, string>> = locale === 'en' ? en : locale === 'zh' ? zh : vi;
  const raw = table[key] ?? en[key] ?? vi[key];
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? String(vars[name]) : match));
}
