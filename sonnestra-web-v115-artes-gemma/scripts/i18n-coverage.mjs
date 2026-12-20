// Đếm số lời gọi pick(locale, { ... }) chưa có bản zh. Dùng làm "ratchet": số thiếu chỉ được giảm, không được tăng.
// Chạy: node scripts/i18n-coverage.mjs            (kiểm tra, lỗi nếu tăng)
//       node scripts/i18n-coverage.mjs --update   (ghi lại baseline sau khi đã dịch thêm)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const baselinePath = path.join(root, 'scripts', 'i18n-baseline.json');
const dirs = ['app', 'components'];

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) walk(f, out);
    else if (f.endsWith('.tsx')) out.push(f);
  }
  return out;
}

/** Trả về nội dung bên trong cặp ngoặc { } bắt đầu tại vị trí `open`, bỏ qua chuỗi và template. */
function braceBody(text, open) {
  let depth = 0, i = open, quote = null;
  for (; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === '\\') { i++; continue; }
      if (c === quote) quote = null;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}') { depth--; if (depth === 0) return text.slice(open + 1, i); }
  }
  return null;
}

let total = 0, missing = 0;
const perFile = [];
for (const d of dirs) {
  for (const file of walk(path.join(root, d))) {
    const text = fs.readFileSync(file, 'utf8');
    const re = /pick\(locale,\s*\{/g;
    let m, fileMissing = 0, fileTotal = 0;
    while ((m = re.exec(text))) {
      const open = text.indexOf('{', m.index);
      const body = braceBody(text, open);
      if (body === null) continue;
      fileTotal++;
      if (!/\bzh\s*:/.test(body)) fileMissing++;
    }
    total += fileTotal; missing += fileMissing;
    if (fileMissing) perFile.push([path.relative(root, file), fileMissing]);
  }
}

console.log(`pick() tổng: ${total}, thiếu zh: ${missing}`);
perFile.sort((a, b) => b[1] - a[1]).slice(0, 15).forEach(([f, n]) => console.log(`  ${n}\t${f}`));

if (process.argv.includes('--update')) {
  fs.writeFileSync(baselinePath, JSON.stringify({ missingZh: missing }, null, 2) + '\n');
  console.log('baseline đã ghi:', missing);
  process.exit(0);
}
const baseline = fs.existsSync(baselinePath) ? JSON.parse(fs.readFileSync(baselinePath, 'utf8')).missingZh : Infinity;
if (missing > baseline) {
  console.error(`LỖI: số vế thiếu zh tăng từ ${baseline} lên ${missing}. Hãy thêm bản zh cho chuỗi mới.`);
  process.exit(1);
}
if (missing < baseline) console.log(`Tốt: đã giảm từ ${baseline} xuống ${missing}. Chạy --update để khóa mức mới.`);
