import { normalizeSearchQuery, SEARCH_MAX_LEN } from '../lib/hongguo/format.ts';
import { check } from './assert.ts';

export function runHongguoSearchTests() {
  console.log('\n--- Testing Hongguo search query normalization ---');

  check(normalizeSearchQuery('  tổng   tài  ') === 'tổng tài', 'gộp khoảng trắng và giữ dấu tiếng Việt');
  check(normalizeSearchQuery('a,b(c)"d"\\e%f_g*h') === 'a b c d e f g h', 'bỏ ký tự đặc biệt của bộ lọc và wildcard');
  check(normalizeSearchQuery('%%__,,') === '', 'chỉ có ký tự đặc biệt thì trả về rỗng');
  check(normalizeSearchQuery('x'.repeat(200)).length === SEARCH_MAX_LEN, 'cắt độ dài tối đa');
  check(normalizeSearchQuery('全职高手') === '全职高手', 'giữ nguyên tiếng Trung');

  console.log('✓ Chuẩn hóa từ khóa tìm kiếm đúng');
}
