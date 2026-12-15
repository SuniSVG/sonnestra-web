import { check } from './assert.ts';
import { resolveLocale, localeFromPathPrefix, localizePath, stripLocalePrefix, HTML_LANG, OG_LOCALE } from '../lib/i18n/config.ts';
import { translate } from '../lib/i18n/translate.ts';
import { pick } from '../lib/i18n/pick.ts';
import { vi as viMessages, zh as zhMessages } from '../lib/i18n/messages.ts';
import { FAQ_ITEMS_VI, FAQ_ITEMS_ZH } from '../config/faq.ts';
import { packName } from '../config/pack-i18n.ts';
import { CREDIT_PACKS } from '../config/pricing.ts';
import { localizedUrls, languageAlternates, withSeo } from '../lib/seo/meta.ts';
import { PAGE_SEO, pageSeo, type PageKey } from '../lib/seo/pages.ts';
import { breadcrumbJsonLd } from '../lib/seo/breadcrumb.ts';
import { SERVICES, serviceJsonLd, serviceFaqJsonLd, getService } from '../lib/seo/services.ts';

export function runSeoI18nTests() {
  console.log('\n--- Testing SEO & i18n (vi / en / zh) ---');

  // Chọn ngôn ngữ: cookie ưu tiên, sau đó theo quốc gia
  check(resolveLocale('zh', 'VN') === 'zh', 'Cookie zh phải thắng IP Việt Nam');
  check(resolveLocale(undefined, 'CN') === 'zh', 'Trung Quốc phải dùng zh');
  check(resolveLocale(undefined, 'TW') === 'zh', 'Đài Loan phải dùng zh');
  check(resolveLocale(undefined, 'VN') === 'vi', 'Việt Nam phải dùng vi');
  check(resolveLocale(undefined, 'US') === 'en', 'Quốc gia khác phải dùng en');
  check(resolveLocale(undefined, undefined) === 'vi', 'Không rõ quốc gia thì mặc định vi');
  check(resolveLocale('xx', 'US') === 'en', 'Cookie không hợp lệ bị bỏ qua');

  // Tiền tố đường dẫn không được khớp nhầm (ví dụ /zhang)
  check(localeFromPathPrefix('/zh/pricing') === 'zh', '/zh/pricing phải nhận diện là zh');
  check(localeFromPathPrefix('/en') === 'en', '/en phải nhận diện là en');
  check(localeFromPathPrefix('/zhang') === null, '/zhang không được coi là tiền tố zh');
  check(localeFromPathPrefix('/pricing') === null, 'Không có tiền tố thì là null');
  check(stripLocalePrefix('/zh/pricing') === '/pricing', 'Bỏ tiền tố zh');
  check(stripLocalePrefix('/zh') === '/', 'Bỏ tiền tố zh ở trang chủ');
  check(localizePath('/pricing', 'zh') === '/zh/pricing', 'Liên kết zh phải có tiền tố /zh');
  check(localizePath('/', 'zh') === '/zh', 'Trang chủ zh là /zh');
  check(localizePath('/pricing', 'vi') === '/pricing', 'Tiếng Việt không thêm tiền tố');
  check(localizePath('/api/v1/jobs', 'zh') === '/api/v1/jobs', 'API không đổi');
  check(HTML_LANG.zh === 'zh-CN' && OG_LOCALE.zh === 'zh_CN', 'Thẻ lang và og:locale của zh');
  console.log('✓ Chọn ngôn ngữ, tiền tố và liên kết');

  // Canonical và hreflang cho cả ba bản
  const home = localizedUrls('/');
  check(home.vi.endsWith('/') && home.en.endsWith('/en') && home.zh.endsWith('/zh'), `URL trang chủ sai: ${JSON.stringify(home)}`);
  const pricing = localizedUrls('/pricing');
  check(pricing.zh.endsWith('/zh/pricing') && pricing.en.endsWith('/en/pricing'), 'URL bảng giá sai');
  const alt = languageAlternates('/pricing');
  check(alt['zh-CN'] === pricing.zh && alt['en-US'] === pricing.en && alt['vi-VN'] === pricing.vi, 'hreflang phải có đủ ba bản');
  check(alt['x-default'] === pricing.vi, 'x-default phải trỏ về tiếng Việt');
  console.log('✓ URL, canonical và hreflang');

  // Mỗi trang công khai có tiêu đề và mô tả thật cho ba ngôn ngữ
  for (const key of Object.keys(PAGE_SEO) as PageKey[]) {
    const page = PAGE_SEO[key];
    for (const locale of ['vi', 'en', 'zh'] as const) {
      const title = page.title[locale];
      const desc = page.description[locale];
      check(title && title.length <= 70, `[${key}/${locale}] tiêu đề rỗng hoặc quá 70 ký tự (${title?.length})`);
      check(desc && desc.length >= 40 && desc.length <= 160, `[${key}/${locale}] mô tả phải từ 40 đến 160 ký tự (${desc?.length})`);
    }
  }
  console.log('✓ Tiêu đề và mô tả mọi trang đủ độ dài');

  // Trang chỉ có tiếng Việt: không lập chỉ mục bản en/zh, canonical trỏ về bản vi
  const mcpZh = pageSeo('mcp', 'zh');
  check(mcpZh.robots && (mcpZh.robots as { index: boolean }).index === false, 'Bản zh của trang chỉ có tiếng Việt phải noindex');
  check((mcpZh.alternates as { canonical: string }).canonical === localizedUrls('/mcp').vi, 'Canonical của bản zh phải trỏ về bản vi');
  const pricingZh = pageSeo('pricing', 'zh');
  check((pricingZh.alternates as { canonical: string }).canonical === localizedUrls('/pricing').zh, 'Canonical bảng giá zh phải là /zh/pricing');
  check(pricingZh.title === PAGE_SEO.pricing.title.zh, 'Tiêu đề bảng giá zh lấy từ registry');
  check((pricingZh.openGraph as { locale: string }).locale === 'zh_CN', 'og:locale của bản zh');
  check((pricingZh.openGraph as { alternateLocale: string[] }).alternateLocale.includes('en_US'), 'og:alternateLocale có bản en');
  check(!(pageSeo('pricing', 'en').alternates as { canonical: string }).canonical.includes('/zh'), 'Bản en không được trỏ về zh');
  console.log('✓ Metadata từng trang theo ngôn ngữ');

  // withSeo cho bản chưa có nội dung thật: canonical về vi
  const fallback = withSeo({ title: 'x' }, '/mcp', 'en', ['vi']);
  check((fallback.alternates as { canonical: string }).canonical === localizedUrls('/mcp').vi, 'withSeo phải canonical về vi khi thiếu bản');

  // Breadcrumb tiếng Trung dùng nhãn 首页 và URL /zh
  const crumbs = breadcrumbJsonLd('https://sonnestra.io.vn', 'zh', [{ label: 'Bảng giá', path: '/pricing' }]) as {
    itemListElement: { name: string; item: string }[];
  };
  check(crumbs.itemListElement[0].name === '首页', 'Nhãn trang chủ zh là 首页');
  check(crumbs.itemListElement[1].item === 'https://sonnestra.io.vn/zh/pricing', 'Breadcrumb zh có URL /zh');
  console.log('✓ Breadcrumb đa ngôn ngữ');

  // Dịch: có bản zh thì dùng, thiếu thì rơi về en rồi vi
  check(translate('zh', 'nav.pricing') === '价格', 'Khóa đã dịch sang zh');
  check(translate('zh', 'settings.resNote') === (zhMessages as Record<string, string>)['settings.resNote'], 'Khóa đã dịch phải dùng bản zh');
  check(translate('vi', 'nav.pricing') === 'Bảng giá', 'Tiếng Việt không đổi');
  // pick: vi/en/zh; thiếu zh thì rơi về en (không rơi về vi)
  check(pick('vi', { vi: 'V', en: 'E' }) === 'V', 'pick vi phải lấy bản vi');
  check(pick('en', { vi: 'V', en: 'E' }) === 'E', 'pick en phải lấy bản en');
  check(pick('zh', { vi: 'V', en: 'E' }) === 'E', 'pick zh thiếu bản zh phải rơi về en');
  check(pick('zh', { vi: 'V', en: 'E', zh: 'Z' }) === 'Z', 'pick zh phải lấy bản zh khi có');
  // Độ phủ tiếng Trung: mọi khóa giao diện đều có bản zh (không rơi về en)
  const missingZh = Object.keys(viMessages).filter((k) => !(zhMessages as Record<string, string>)[k]);
  check(missingZh.length === 0, `Thiếu bản zh cho ${missingZh.length} khóa: ${missingZh.slice(0, 5).join(', ')}`);
  check(FAQ_ITEMS_ZH.length === FAQ_ITEMS_VI.length, 'FAQ zh phải có cùng số câu hỏi với vi');
  check(CREDIT_PACKS.every((p) => /[\u4e00-\u9fff]/.test(packName(p, 'zh'))), 'Tên gói zh phải là chữ Hán');
  console.log('✓ Độ phủ tiếng Trung (khóa, FAQ, gói)');
  console.log('✓ Chọn chuỗi theo ngôn ngữ (pick)');
  console.log('✓ Dịch theo chuỗi dự phòng zh → en → vi');

  // Trang dịch vụ: nội dung đủ, không trùng slug, Offer giá 0 chỉ cho bản miễn phí
  const slugs = new Set<string>();
  for (const svc of SERVICES) {
    check(!slugs.has(svc.slug), `Trùng slug dịch vụ: ${svc.slug}`);
    slugs.add(svc.slug);
    check(svc.related.every((r) => getService(r)) && !svc.related.includes(svc.slug), `[${svc.slug}] liên kết liên quan không hợp lệ`);
    for (const locale of ['vi', 'en', 'zh'] as const) {
      const c = svc.copy[locale];
      check(c.title.length <= 70, `[${svc.slug}/${locale}] tiêu đề quá 70 ký tự (${c.title.length})`);
      check(c.description.length >= 40 && c.description.length <= 160, `[${svc.slug}/${locale}] mô tả ngoài 40-160 (${c.description.length})`);
      check(c.benefits.length === 3 && c.steps.length === 3 && c.faqs.length === 2, `[${svc.slug}/${locale}] thiếu lợi ích, bước hoặc FAQ`);
      check(c.faqs.every((f) => /[?？]$/.test(f.q) && f.a.length > 20), `[${svc.slug}/${locale}] FAQ không đạt yêu cầu`);
    }
    const app = serviceJsonLd(svc.slug, 'vi', 'https://sonnestra.io.vn') as { offers?: { price: string } } | null;
    check(app !== null, `[${svc.slug}] thiếu JSON-LD`);
    check((app?.offers !== undefined) === svc.free, `[${svc.slug}] Offer giá 0 phải khớp với free`);
    const faq = serviceFaqJsonLd(svc.slug, 'zh') as { mainEntity: unknown[] } | null;
    check(faq?.mainEntity.length === 2, `[${svc.slug}] FAQPage phải có đúng 2 câu hỏi`);
  }
  check(serviceJsonLd('khong-co', 'vi', 'https://x.vn') === null, 'Slug lạ không có JSON-LD');
  console.log('✓ Nội dung và dữ liệu có cấu trúc của từng dịch vụ');
}
