import { mediaUriFor, generateMediaUrl } from '../lib/storage.ts';

const OWNER = '6f1d3c0e-1111-4aaa-9bbb-222233334444';
const SECRET = 'test_storage_secret_0123456789_abcdefgh';

export function runStorageTests() {
  console.log('\n--- Testing media key handling (storage) ---');

  if (mediaUriFor('6f1d3c0e-job.mp4') !== '/videos/6f1d3c0e-job.mp4') throw new Error('key phẳng phải về /videos/');
  if (mediaUriFor(`${OWNER}/${OWNER}.mp4`) !== `/videos/${OWNER}/${OWNER}.mp4`) throw new Error('key theo người dùng phải về /videos/<owner>/');
  if (mediaUriFor(`${OWNER}/ugc-mai-linh-warm-01.mp4`) !== `/ugc/${OWNER}/ugc-mai-linh-warm-01.mp4`) throw new Error('clip UGC phải về /ugc/');
  console.log('✓ Ánh xạ đúng cho key phẳng, theo người dùng và UGC');

  for (const bad of ['../etc/passwd.mp4', `${OWNER}/../x.mp4`, `/etc/x.mp4`, `a/b/c.mp4`, 'notuuid/x.mp4', '', `${OWNER}/x.exe`]) {
    let threw = false;
    try { mediaUriFor(bad); } catch { threw = true; }
    if (!threw) throw new Error(`key không an toàn phải bị từ chối: ${bad}`);
  }
  console.log('✓ Từ chối key có "..", đường dẫn tuyệt đối, thư mục lạ, đuôi lạ');

  process.env.MEDIA_BASE_URL = 'https://media.example.test/';
  process.env.STORAGE_SECRET = SECRET;
  const url = generateMediaUrl(`${OWNER}/${OWNER}.mp4`, 1_700_000_000);
  if (!url.startsWith(`https://media.example.test/videos/${OWNER}/${OWNER}.mp4?md5=`)) throw new Error(`URL sai: ${url}`);
  if (!url.endsWith('&expires=1700000600')) throw new Error(`hạn ký sai: ${url}`);
  const md5 = new URL(url).searchParams.get('md5') || '';
  if (md5.includes('=') || md5.length === 0) throw new Error('md5 phải là base64url không có "="');
  console.log('✓ Link ký đúng đường dẫn đầy đủ, hết hạn sau 10 phút');
}
