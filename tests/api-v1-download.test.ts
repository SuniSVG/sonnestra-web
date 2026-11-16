import { check } from './assert.ts';
import {
  MEDIA_LINK_TTL_SECONDS,
  buildDownloadPayload,
  contentTypeFor,
  downloadFilename,
  fileExtension,
  parseDownloadFormat,
} from '../lib/api-v1/download.ts';

const JOB = '6f1d3c0e-1111-4aaa-9bbb-222233334444';

function testContentType() {
  console.log('  • kiểu nội dung theo đuôi file (video và ảnh)');
  check(contentTypeFor(`${JOB}/${JOB}.mp4`) === 'video/mp4', 'mp4 → video/mp4');
  check(contentTypeFor(`${JOB}/${JOB}.png`) === 'image/png', 'png → image/png');
  check(contentTypeFor(`${JOB}/${JOB}.jpg`) === 'image/jpeg', 'jpg → image/jpeg');
  check(contentTypeFor(`${JOB}/${JOB}.webp`) === 'image/webp', 'webp → image/webp');
  check(contentTypeFor(`${JOB}/${JOB}.exe`) === 'application/octet-stream', 'đuôi lạ → octet-stream');
  check(fileExtension(`${JOB}/${JOB}.MP4`) === 'mp4', 'đuôi được chuyển về chữ thường');
}

function testFilename() {
  console.log('  • tên file gợi ý khi tải về');
  check(downloadFilename(JOB, `${JOB}/${JOB}.mp4`) === `sonnestra-${JOB}.mp4`, 'tên video có đuôi mp4');
  check(downloadFilename(JOB, `${JOB}/${JOB}.png`) === `sonnestra-${JOB}.png`, 'tên ảnh có đuôi png');
}

function testPayload() {
  console.log('  • payload JSON của endpoint tải file');
  const now = 1_700_000_000;
  const url = `https://media.example.test/videos/${JOB}/${JOB}.mp4?md5=abc&expires=${now + MEDIA_LINK_TTL_SECONDS}`;
  const p = buildDownloadPayload({ jobId: JOB, outputKey: `${JOB}/${JOB}.mp4`, url, nowSeconds: now });
  check(p.url === url, 'trả đúng link có chữ ký');
  check(p.expires_in === 600 && MEDIA_LINK_TTL_SECONDS === 600, 'link hết hạn sau 10 phút');
  check(p.expires_at === new Date((now + 600) * 1000).toISOString(), 'expires_at là ISO của thời điểm hết hạn');
  check(p.content_type === 'video/mp4', 'content_type đúng');
  check(p.filename === `sonnestra-${JOB}.mp4`, 'filename đúng');
  check(!('output_key' in p) && !('user_id' in p), 'không lộ đường dẫn lưu trữ hay user_id');
}

function testFormat() {
  console.log('  • tham số format');
  check(parseDownloadFormat(null) === 'redirect', 'không truyền → redirect (302)');
  check(parseDownloadFormat('') === 'redirect', 'rỗng → redirect (302)');
  check(parseDownloadFormat('redirect') === 'redirect', 'redirect → redirect');
  check(parseDownloadFormat('json') === 'json', 'json → json');
  check(parseDownloadFormat('xml') === null, 'giá trị lạ → null (400)');
}

export function runApiDownloadTests() {
  console.log('\n⬇️  Test tải file API (/api/v1/jobs/{id}/download)');
  testContentType();
  testFilename();
  testPayload();
  testFormat();
}
