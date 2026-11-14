import { en, vi, type MessageKey } from './messages';
import type { Locale } from './config';

/** Dịch một khóa; thiếu bản dịch thì rơi về tiếng Việt. Thay {ten} bằng tham số. */
export function translate(locale: Locale, key: MessageKey, vars?: Record<string, string | number>): string {
  const table: Record<string, string> = locale === 'en' ? en : vi;
  const raw = table[key] ?? vi[key];
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? String(vars[name]) : match));
}
