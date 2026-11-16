import { check } from './assert.ts';
import { BRAND_ALIASES, HOME_KEYWORDS, KEYWORD_PAGES } from '../config/seo-keywords.ts';

function testPages() {
  console.log('  • trang đích từ khóa: đường dẫn, hai ngôn ngữ, độ dài');
  const paths = KEYWORD_PAGES.map((p) => p.path);
  check(new Set(paths).size === paths.length, 'đường dẫn trang đích không trùng');
  for (const page of KEYWORD_PAGES) {
    check(page.path.startsWith('/') && !page.path.startsWith('/en'), `đường dẫn ${page.path} hợp lệ`);
    for (const lang of ['vi', 'en'] as const) {
      check(page.title[lang].length > 0 && page.title[lang].length <= 70, `${page.path} ${lang}: title 1-70 ký tự (${page.title[lang].length})`);
      check(page.description[lang].length >= 100 && page.description[lang].length <= 165, `${page.path} ${lang}: description 100-165 ký tự (${page.description[lang].length})`);
      check(page.keywords[lang].length >= 3, `${page.path} ${lang}: có ít nhất 3 từ khóa`);
      check(page.h1[lang].length > 0 && page.lead[lang].length > 0, `${page.path} ${lang}: có h1 và đoạn mở đầu`);
      check(page.sections[lang].length >= 2, `${page.path} ${lang}: có ít nhất 2 mục nội dung`);
      check(page.faq[lang].length >= 2, `${page.path} ${lang}: có ít nhất 2 câu hỏi FAQ`);
      for (const f of page.faq[lang]) check(f.q.endsWith('?'), `${page.path} ${lang}: câu hỏi kết thúc bằng dấu ?`);
    }
  }
  console.log('  • đủ trang đích: miễn phí, text to video, image to video');
  check(paths.includes('/free-ai-video') && paths.includes('/tao-video-ai') && paths.includes('/image-to-video-ai'), 'có đủ ba trang đích');
}

function testKeywords() {
  console.log('  • từ khóa: không trùng lặp, có cụm "free ai video" và "tạo video ai miễn phí"');
  for (const lang of ['vi', 'en'] as const) {
    const list = HOME_KEYWORDS[lang].map((k) => k.toLowerCase());
    check(new Set(list).size === list.length, `từ khóa trang chủ ${lang} không trùng`);
  }
  check(HOME_KEYWORDS.en.includes('free ai video'), 'có "free ai video" (en)');
  check(HOME_KEYWORDS.vi.includes('tạo video ai miễn phí'), 'có "tạo video ai miễn phí" (vi)');
}

function testBrandAliases() {
  console.log('  • cách viết tên thương hiệu: có các biến thể gõ nhầm');
  const lower = BRAND_ALIASES.map((a) => a.toLowerCase());
  check(new Set(lower).size === lower.length, 'không có cách viết trùng');
  for (const v of ['sonnestra', 'sonestra', 'sonnesta']) {
    check(lower.includes(v), `có cách viết "${v}"`);
  }
}

export function runSeoKeywordTests() {
  console.log('\n🔎 Test cấu hình SEO và từ khóa');
  testPages();
  testKeywords();
  testBrandAliases();
}
