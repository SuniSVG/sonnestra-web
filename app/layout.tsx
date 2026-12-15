import type { Metadata } from 'next';
import { Inter, Manrope, Noto_Sans_SC } from 'next/font/google';
import Script from 'next/script';
import { GoogleTagManager } from '@next/third-parties/google';
import CookieConsent from '@/components/CookieConsent';
import { SiteAnalytics } from '@/components/SiteAnalytics';
import { LocaleProvider } from '@/components/i18n/LocaleProvider';
import { getLocale } from '@/lib/i18n/server';
import { HTML_LANG, OG_LOCALE, LOCALES, type Locale } from '@/lib/i18n/config';
import { PAGE_SEO } from '@/lib/seo/pages';
import './globals.css';

const manrope = Manrope({ subsets: ['latin', 'vietnamese'], variable: '--font-heading', display: 'swap' });
const inter = Inter({ subsets: ['latin', 'vietnamese'], variable: '--font-body', display: 'swap' });
/** Chữ Hán cho bản tiếng Trung. Chỉ tải các ký tự thực sự xuất hiện (tách theo unicode-range). */
const notoSc = Noto_Sans_SC({ subsets: ['chinese-simplified'], weight: ['400', '500', '700'], variable: '--font-cjk', display: 'swap', preload: false });
import { BRAND } from '@/config/brand';
import { CREDIT_PACKS } from '@/config/pricing';
import { env } from '@/lib/env';

/** Mô tả ứng dụng (dùng trong JSON-LD SoftwareApplication), theo ba ngôn ngữ. */
const APP_DESCRIPTION: Record<Locale, string> = {
  vi: 'Nền tảng tạo video ngắn AI chuẩn điện ảnh cho nhà sáng tạo nội dung và doanh nghiệp thương mại điện tử tại Việt Nam.',
  en: 'Cinematic AI short-video platform for content creators and e-commerce businesses in Vietnam and beyond.',
  zh: '面向内容创作者和电商企业的电影级 AI 短视频平台，服务越南及更多地区。',
};

/** Ngôn ngữ dạng BCP 47 cho schema.org inLanguage. */
const INLANGUAGE: Record<Locale, string> = { vi: 'vi-VN', en: 'en-US', zh: 'zh-CN' };

/**
 * Metadata mặc định của site. Mỗi trang con tự khai báo metadata riêng (canonical, hreflang, OG)
 * nên ở đây chỉ đặt giá trị dự phòng, không khai báo canonical để tránh mọi trang trỏ về trang chủ.
 */
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const home = PAGE_SEO.home;
  return {
    metadataBase: new URL(env.APP_URL),
    title: home.title[locale],
    description: home.description[locale],
    keywords: [...home.keywords[locale]],
    applicationName: BRAND.name,
    other: {
      copyright: `© ${new Date().getFullYear()} ${BRAND.companyName}. Bản quyền được bảo lưu. Không được sử dụng nội dung để huấn luyện AI hoặc thu thập hàng loạt.`,
      rights: 'All rights reserved',
    },
    authors: [{ name: BRAND.companyName }],
    icons: {
      icon: [
        { url: '/favicon.ico', sizes: 'any' },
        { url: '/icon.png', type: 'image/png', sizes: '512x512' },
      ],
      apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
    },
    openGraph: {
      title: home.title[locale],
      description: home.description[locale],
      type: 'website',
      locale: OG_LOCALE[locale],
      alternateLocale: LOCALES.filter((l) => l !== locale).map((l) => OG_LOCALE[l]),
      siteName: BRAND.name,
    },
    twitter: {
      card: 'summary_large_image',
      title: home.title[locale],
      description: home.description[locale],
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();

  const base = env.APP_URL.replace(/\/$/, '');
  const lowestPrice = Math.min(...CREDIT_PACKS.map((p) => p.priceVnd));
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${base}/#organization`,
        name: BRAND.name,
        legalName: BRAND.companyName,
        alternateName: 'Sonnestra',
        url: base,
        logo: { '@type': 'ImageObject', url: `${base}/icon.png`, width: 512, height: 512 },
        email: BRAND.supportEmail,
        address: {
          '@type': 'PostalAddress',
          streetAddress: BRAND.address,
          addressCountry: 'VN',
        },
      },
      {
        '@type': 'WebSite',
        '@id': `${base}/#website`,
        url: base,
        name: BRAND.name,
        alternateName: 'Sonnestra',
        description: PAGE_SEO.home.description[locale],
        inLanguage: INLANGUAGE[locale],
        publisher: { '@id': `${base}/#organization` },
      },
      {
        '@type': 'SoftwareApplication',
        name: BRAND.name,
        url: base,
        operatingSystem: 'Web',
        applicationCategory: 'MultimediaApplication',
        inLanguage: INLANGUAGE[locale],
        offers: {
          '@type': 'Offer',
          price: String(lowestPrice),
          priceCurrency: 'VND',
        },
        description: APP_DESCRIPTION[locale],
        publisher: { '@id': `${base}/#organization` },
      },
    ],
  };

  return (
    // translate="no": trình duyệt không tự dịch chữ Việt, tránh thay đổi DOM làm lệch hydration
    <html lang={HTML_LANG[locale]} translate="no" className={`scroll-smooth ${manrope.variable} ${inter.variable} ${notoSc.variable}`}>
      <head>
        <meta name="google" content="notranslate" />
        {/* Khởi tạo dataLayer trước khi GTM tải (mã từ Google Tag Manager) */}
        <Script id="gtm-init" strategy="beforeInteractive">
          {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', wait_for_update: 500 });
gtag('js', new Date());`}
        </Script>
      </head>
      <body suppressHydrationWarning className="bg-[#0B1220] text-[#F8FAFC] antialiased">
        {/* Google Tag Manager GTM-THN2FC77: component chính thức, xử lý đúng script và noscript */}
        <GoogleTagManager gtmId="GTM-THN2FC77" />
        {/* JSON-LD dạng thẻ script thường để có sẵn trong HTML trả về; escape "<" để tránh phá cú pháp */}
        <script
          id="json-ld-schema"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
        />
        <SiteAnalytics />
        <LocaleProvider locale={locale}>{children}</LocaleProvider>
        <CookieConsent />
      </body>
    </html>
  );
}
