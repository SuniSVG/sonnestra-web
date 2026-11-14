import { env } from '@/lib/env';

/** Địa chỉ gốc của site, chỉ dùng ở server (đọc từ env). */
export function siteOrigin(): string {
  return env.APP_URL.replace(/\/$/, '');
}
