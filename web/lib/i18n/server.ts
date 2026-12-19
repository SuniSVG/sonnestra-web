import { headers } from 'next/headers';
import { DEFAULT_LOCALE, LOCALE_HEADER, isLocale, type Locale } from './config';

/** Ngôn ngữ của yêu cầu hiện tại, do middleware gắn vào. Dùng trong server component. */
export async function getLocale(): Promise<Locale> {
  const h = await headers();
  const value = h.get(LOCALE_HEADER);
  return isLocale(value) ? value : DEFAULT_LOCALE;
}
