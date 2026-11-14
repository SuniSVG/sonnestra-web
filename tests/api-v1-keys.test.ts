import { check } from './assert.ts';
import {
  generateApiKey,
  hashApiKey,
  isWellFormedApiKey,
  keyDisplayPrefix,
  readBearerKey,
} from '../lib/api-v1/key-format.ts';

function testGenerate() {
  console.log('  • sinh API key');
  const a = generateApiKey();
  const b = generateApiKey();
  check(isWellFormedApiKey(a), 'khóa sinh ra đúng định dạng snk_ + 43 ký tự');
  check(a !== b, 'hai khóa liên tiếp khác nhau');
  check(a.startsWith('snk_'), 'có tiền tố snk_');
}

function testHash() {
  console.log('  • băm khóa');
  const k = generateApiKey();
  const h = hashApiKey(k);
  check(h === hashApiKey(k), 'băm cùng khóa cho cùng kết quả');
  check(h.length === 64 && /^[0-9a-f]+$/.test(h), 'SHA-256 hex dài 64 ký tự');
  check(!h.includes(k), 'hash không chứa khóa gốc');
  check(hashApiKey(k + 'x') !== h, 'khóa khác cho hash khác');
  check(keyDisplayPrefix(k).length === 12, 'tiền tố hiển thị 12 ký tự');
}

function testFormatRejects() {
  console.log('  • từ chối khóa sai định dạng');
  check(!isWellFormedApiKey(''), 'chuỗi rỗng bị từ chối');
  check(!isWellFormedApiKey('snk_short'), 'khóa quá ngắn bị từ chối');
  check(!isWellFormedApiKey('abc_' + 'a'.repeat(43)), 'sai tiền tố bị từ chối');
  check(!isWellFormedApiKey('snk_' + 'a'.repeat(42) + '!'), 'ký tự lạ bị từ chối');
}

function testBearer() {
  console.log('  • đọc header Authorization');
  const k = generateApiKey();
  check(readBearerKey(`Bearer ${k}`) === k, 'Bearer hợp lệ được đọc');
  check(readBearerKey(`bearer ${k}`) === k, 'tiền tố Bearer không phân biệt hoa thường');
  check(readBearerKey(`Bearer   ${k}  `) === k, 'cho phép khoảng trắng thừa');
  check(readBearerKey(null) === null, 'thiếu header trả về null');
  check(readBearerKey(`Basic ${k}`) === null, 'sai scheme bị từ chối');
  check(readBearerKey('Bearer snk_bad') === null, 'khóa sai định dạng bị từ chối');
}

export function runApiKeyTests() {
  console.log('\n🔑 Test API key (/api/v1)');
  testGenerate();
  testHash();
  testFormatRejects();
  testBearer();
}
