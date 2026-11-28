import { check } from './assert.ts';
import { buildCsp, buildSiteCsp, generateNonce, originOf } from '../lib/security/csp.ts';

function directive(csp: string, name: string): string[] {
  const found = csp.split(';').map((d) => d.trim()).find((d) => d.startsWith(`${name} `) || d === name);
  return found ? found.split(/\s+/).slice(1) : [];
}

export async function runSecurityHeaderTests() {
  console.log('\n🛡  Test CSP và header bảo mật');

  const prod = buildCsp({ isDev: false });
  check(directive(prod, 'default-src').join() === "'self'", 'default-src chỉ cho phép self');
  check(directive(prod, 'object-src').join() === "'none'", 'object-src bị chặn');
  check(directive(prod, 'frame-ancestors').join() === "'none'", 'không cho nhúng iframe');
  check(directive(prod, 'base-uri').join() === "'self'", 'base-uri khoá về self');
  check(prod.includes('upgrade-insecure-requests'), 'production tự nâng cấp HTTP lên HTTPS');
  check(!directive(prod, 'script-src').includes("'unsafe-eval'"), 'production không có unsafe-eval');
  check(directive(prod, 'script-src').includes("'wasm-unsafe-eval'"), 'vẫn cho WASM (onnxruntime, g2p)');
  check(!/\*(\s|;|$)/.test(directive(prod, 'script-src').join(' ')), 'script-src không có ký tự đại diện trần');
  console.log('  • các directive nền tảng');

  // VieNeu: worker cùng origin + blob, onnxruntime nạp từ jsdelivr, model từ Hugging Face
  check(directive(prod, 'worker-src').includes('blob:'), 'worker-src cho phép blob:');
  check(directive(prod, 'script-src').includes('https://cdn.jsdelivr.net'), 'nạp được onnxruntime từ jsdelivr');
  check(directive(prod, 'connect-src').includes('https://*.hf.co'), 'tải được file LFS của Hugging Face');
  check(directive(prod, 'media-src').includes('blob:'), 'phát được audio blob');
  check(directive(prod, 'img-src').includes('blob:'), 'xem trước ảnh tải lên (blob)');
  console.log('  • tính năng giọng nói và tải ảnh không bị chặn');

  // Supabase dùng domain riêng: phải được thêm tự động, kèm WebSocket
  const custom = buildCsp({ extraUrls: ['https://db.example-brand.vn/', '/vieneu', undefined, 'not a url'] });
  check(directive(custom, 'connect-src').includes('https://db.example-brand.vn'), 'origin Supabase tuỳ chỉnh được thêm');
  check(directive(custom, 'connect-src').includes('wss://db.example-brand.vn'), 'có cả wss:// cho realtime');
  check(!custom.includes('/vieneu'), 'URL tương đối bị bỏ qua');
  check(originOf('javascript:alert(1)') === null, 'scheme lạ bị từ chối');
  console.log('  • origin động từ biến môi trường');

  const dev = buildCsp({ isDev: true });
  check(directive(dev, 'script-src').includes("'unsafe-eval'"), 'dev cần unsafe-eval cho React refresh');
  check(!dev.includes('upgrade-insecure-requests'), 'dev trên localhost HTTP không bị nâng cấp');
  console.log('  • chế độ dev');

  // Có nonce: script-src không còn unsafe-inline / unsafe-eval (đây là điều máy quét kiểm tra)
  const nonce = generateNonce();
  const strict = buildCsp({ nonce });
  const strictScripts = directive(strict, 'script-src');
  check(strictScripts.includes(`'nonce-${nonce}'`), 'script-src mang nonce của yêu cầu');
  check(strictScripts.includes("'strict-dynamic'"), 'strict-dynamic cho GTM và loader onnxruntime');
  check(!strictScripts.includes("'unsafe-inline'"), 'script-src không còn unsafe-inline khi có nonce');
  check(!strictScripts.includes("'unsafe-eval'"), 'script-src không có unsafe-eval ở production');
  check(strictScripts.includes("'wasm-unsafe-eval'"), 'nonce không làm mất quyền chạy WASM');
  check(generateNonce() !== generateNonce(), 'mỗi yêu cầu một nonce khác nhau');
  check(/^[A-Za-z0-9+/=]{22,}$/.test(nonce), 'nonce là base64 hợp lệ');
  check(buildSiteCsp(nonce).includes(`'nonce-${nonce}'`), 'buildSiteCsp truyền nonce xuống');
  console.log('  • CSP có nonce, không unsafe-inline trong script-src');

  // Cấu hình thật: CSP phải ở dạng áp dụng, không được quay lại Report-Only
  const mod = await import('../next.config.ts');
  const config = (mod.default ?? mod) as { headers?: () => Promise<Array<{ source: string; headers: Array<{ key: string; value: string }> }>> };
  const rules = await config.headers!();
  const all = rules.find((r) => r.source === '/(.*)')!.headers;
  const keys = all.map((h) => h.key);
  // CSP do middleware gắn (cần nonce theo từng yêu cầu); next.config không được đặt thêm CSP tĩnh
  check(!keys.includes('Content-Security-Policy'), 'CSP tĩnh không còn trong next.config (middleware đặt CSP có nonce)');
  check(!keys.includes('Content-Security-Policy-Report-Only'), 'không còn Report-Only');
  const mw = (await import('node:fs')).readFileSync(new URL('../middleware.ts', import.meta.url), 'utf8');
  check(mw.includes("'Content-Security-Policy'") && mw.includes('generateNonce'), 'middleware gắn CSP có nonce');
  check(mw.includes('ADMIN_PATH_RE') && mw.includes('status: 404'), 'middleware trả 404 cho /admin khi chưa có phiên');
  check(keys.includes('Cross-Origin-Opener-Policy'), 'có COOP');
  check(keys.includes('Strict-Transport-Security'), 'có HSTS');
  const noindexSources = rules.filter((r) => r.headers.some((h) => h.key === 'X-Robots-Tag')).map((r) => r.source);
  for (const s of ['/admin/:path*', '/en/admin/:path*', '/api/:path*', '/_sb/:path*']) {
    check(noindexSources.includes(s), `X-Robots-Tag cho ${s}`);
  }
  console.log('  • next.config.ts: COOP, HSTS, noindex; middleware: CSP nonce, cổng admin');
}
