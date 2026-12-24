import { timingSafeEqual } from 'crypto';

/** So sánh khóa bí mật của worker, không rò rỉ thời gian. Chỉ dùng trên server. */
export function secretMatches(given: string | undefined, expected: string | undefined): boolean {
  if (!given || !expected) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
