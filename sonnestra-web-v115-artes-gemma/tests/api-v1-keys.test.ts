import { check } from './assert.ts';
import {
  generateApiKey,
  hashApiKey,
  isWellFormedApiKey,
  keyDisplayPrefix,
  readBearerKey,
  readApiKey,
  normalizeApiKeyInput,
  API_KEY_LENGTH,
} from '../lib/api-v1/key-format.ts';
import { API_V1_CORS_HEADERS, isApiV1Path } from '../lib/api-v1/cors.ts';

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

function hdrs(o: Record<string, string>) {
  const m = new Map(Object.entries(o).map(([k, v]) => [k.toLowerCase(), v]));
  return { get: (n: string) => m.get(n.toLowerCase()) ?? null };
}

function testReadApiKey() {
  console.log('  • đọc khóa linh hoạt cho app khác và PowerShell');
  const k = generateApiKey();
  const ok = (h: Record<string, string>) => {
    const r = readApiKey(hdrs(h));
    return r.ok && r.key === k;
  };
  check(ok({ Authorization: `Bearer ${k}` }), 'Bearer chuẩn');
  check(ok({ authorization: `bearer   ${k}  ` }), 'Bearer thường, thừa khoảng trắng');
  check(ok({ Authorization: k }), 'khóa trần trong Authorization');
  check(ok({ Authorization: `Token ${k}` }), 'scheme Token');
  check(ok({ Authorization: `ApiKey ${k}` }), 'scheme ApiKey');
  check(ok({ 'X-API-Key': k }), 'header X-API-Key');
  check(ok({ 'x-api-key': `  ${k}\r\n` }), 'X-API-Key thừa xuống dòng');
  check(ok({ 'Api-Key': k }), 'header Api-Key');
  check(ok({ Authorization: `Bearer "${k}"` }), 'khóa bọc dấu nháy kép');
  check(ok({ Authorization: `Bearer '${k}'` }), 'khóa bọc dấu nháy đơn');
  check(ok({ Authorization: `Bearer <${k}>` }), 'khóa bọc dấu <>');
  check(ok({ Authorization: `Bearer \uFEFF${k}` }), 'khóa dính BOM (PowerShell đọc tệp UTF-8)');
  check(ok({ Authorization: `Bearer ${k.slice(0, 10)}\u200B${k.slice(10)}` }), 'khóa dính ký tự rộng bằng 0');
  check(ok({ Authorization: 'Bearer snk_bad', 'X-API-Key': k }), 'Authorization sai nhưng X-API-Key đúng thì vẫn nhận');
  const miss = readApiKey(hdrs({}));
  check(!miss.ok && miss.reason === 'missing', 'không có header là missing');
  const empty = readApiKey(hdrs({ Authorization: '   ' }));
  check(!empty.ok && empty.reason === 'missing', 'header rỗng là missing');
  const bad = readApiKey(hdrs({ Authorization: `Bearer ${k.slice(0, 30)}` }));
  check(!bad.ok && bad.reason === 'malformed' && bad.length === 30, 'khóa bị cắt là malformed kèm độ dài, không lộ khóa');
  check(!readApiKey(hdrs({ Authorization: `Basic ${k}` })).ok, 'scheme Basic bị từ chối');
  check(API_KEY_LENGTH === 47, 'khóa dài 47 ký tự');
  check(normalizeApiKeyInput(`"  ${k} "`) === k, 'normalize bỏ nháy và khoảng trắng');
}

function testCors() {
  console.log('  • CORS và đường dẫn API riêng');
  check(isApiV1Path('/api/v1'), '/api/v1');
  check(isApiV1Path('/api/v1/jobs/abc'), '/api/v1/jobs/abc');
  check(!isApiV1Path('/api/v10/jobs'), '/api/v10 không phải v1');
  check(!isApiV1Path('/api/jobs'), '/api/jobs nội bộ không nhận CORS mở');
  check(!isApiV1Path('/en/api/v1/me'), 'tiền tố ngôn ngữ không áp dụng');
  check(API_V1_CORS_HEADERS['Access-Control-Allow-Origin'] === '*', 'cho mọi nguồn gốc (không dùng cookie)');
  check(/authorization/i.test(API_V1_CORS_HEADERS['Access-Control-Allow-Headers']) && /x-api-key/i.test(API_V1_CORS_HEADERS['Access-Control-Allow-Headers']), 'cho phép header Authorization và X-API-Key');
  check(/OPTIONS/.test(API_V1_CORS_HEADERS['Access-Control-Allow-Methods']) && /POST/.test(API_V1_CORS_HEADERS['Access-Control-Allow-Methods']), 'cho phép POST và OPTIONS');
}

export function runApiKeyTests() {
  console.log('\n🔑 Test API key (/api/v1)');
  testGenerate();
  testReadApiKey();
  testCors();
  testHash();
  testFormatRejects();
  testBearer();
}
