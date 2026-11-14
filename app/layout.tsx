import type { Metadata } from 'next';
import { Inter, Manrope } from 'next/font/google';
import Script from 'next/script';
import { GoogleTagManager } from '@next/third-parties/google';
import CookieConsent from '@/components/CookieConsent';
import { SiteAnalytics } from '@/components/SiteAnalytics';
import { LocaleProvider } from '@/components/i18n/LocaleProvider';
import { getLocale } from '@/lib/i18n/server';
import './globals.css';

const manrope = Manrope({ subsets: ['latin', 'vietnamese'], variable: '--font-heading', display: 'swap' });
const inter = Inter({ subsets: ['latin', 'vietnamese'], variable: '--font-body', display: 'swap' });
import { BRAND } from '@/config/brand';

export const metadata: Metadata = {
  title: `${BRAND.name} - Nền tảng Tạo Video AI Chuyên nghiệp`,
  description:
    'Nền tảng tạo video AI chuyên nghiệp dành cho nhà sáng tạo nội dung, doanh nghiệp thương mại điện tử và agency marketing Việt Nam.',
  keywords: [
    'video ai',
    'tạo video bằng ai',
    'ai video việt nam',
    'video tiktok ai',
    'sonnestra',
    'quảng cáo short video',
  ],
  authors: [{ name: BRAND.companyName }],
  openGraph: {
    title: `${BRAND.name} - Nền tảng Tạo Video AI Chuyên nghiệp`,
    description:
      'Nền tảng tạo video AI chuyên nghiệp dành cho nhà sáng tạo nội dung, doanh nghiệp thương mại điện tử và agency marketing Việt Nam.',
    type: 'website',
    locale: 'vi_VN',
    siteName: BRAND.name,
  },
  twitter: {
    card: 'summary_large_image',
    title: `${BRAND.name} - Nền tảng Tạo Video AI Chuyên nghiệp`,
    description:
      'Nền tảng tạo video AI chuyên nghiệp dành cho nhà sáng tạo nội dung, doanh nghiệp thương mại điện tử và agency marketing Việt Nam.',
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: BRAND.name,
    operatingSystem: 'All',
    applicationCategory: 'MultimediaApplication',
    offers: {
      '@type': 'Offer',
      price: '15000',
      priceCurrency: 'VND',
    },
    description:
      'Nền tảng tạo video ngắn AI chuẩn điện ảnh cho nhà sáng tạo nội dung và doanh nghiệp thương mại điện tử tại Việt Nam.',
  };

  return (
    // translate="no": trình duyệt không tự dịch chữ Việt, tránh thay đổi DOM làm lệch hydration
    <html lang={locale} translate="no" className={`scroll-smooth ${manrope.variable} ${inter.variable}`}>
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
        <Script
          id="json-ld-schema"
          type="application/ld+json"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <SiteAnalytics />
        <LocaleProvider locale={locale}>{children}</LocaleProvider>
        <CookieConsent />
      </body>
    </html>
  );
}
