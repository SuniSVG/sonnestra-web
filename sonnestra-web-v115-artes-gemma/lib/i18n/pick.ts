import type { Locale } from './config';

/**
 * Chọn chuỗi theo ngôn ngữ. Thiếu bản zh thì dùng bản en (cùng hành vi với translate()).
 * Thay cho mẫu nhị phân `en ? a : b`, vốn làm tiếng Trung rơi về tiếng Việt hoặc tiếng Anh một cách ngẫu nhiên.
 */
export interface LocalizedValue<T> {
  vi: T;
  en: T;
  zh?: T;
}

export function pick<T>(locale: Locale, value: LocalizedValue<T>): T {
  if (locale === 'zh') return value.zh ?? value.en;
  if (locale === 'en') return value.en;
  return value.vi;
}
