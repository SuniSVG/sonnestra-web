import type { Metadata } from 'next';
import { Inter, Manrope } from 'next/font/google';
import Script from 'next/script';
import { GoogleTagManager } from '@next/third-parties/google';
import CookieConsent from '@/components/CookieConsent';
import { SiteAnalytics } from '@/components/SiteAnalytics';
import { LocaleProvider } from '@/components/i18n/LocaleProvider';
import { headers } from 'next/headers';
import { getLocale } from '@/lib/i18n/server';
import './globals.css';

const manrope = Manrope({ subsets: ['latin', 'vietnamese'], variable: '--font-heading', display: 'swap' });
const inter = Inter({ subsets: ['latin', 'vietnamese'], variable: '--font-body', display: 'swap' });
import { BRAND } from '@/config/brand';
import { CREDIT_PACKS } from '@/config/pricing';
import { env } from '@/lib/env';
import { BRAND_ALIASES, HOME_KEYWORDS } from '@/config/seo-keywords';

const SITE_COPY = {
  vi: {
    title: `${BRAND.name} - Nền tảng Tạo Video AI Chuyên nghiệp`,
    description:
      'Nền tảng tạo video AI chuyên nghiệp dành cho nhà sáng tạo nội dung, doanh nghiệp thương mại điện tử và agency marketing Việt Nam.',
    keywords: HOME_KEYWORDS.vi,
    appDescription:
      'Nền tảng tạo video ngắn AI chuẩn điện ảnh cho nhà sáng tạo nội dung và doanh nghiệp thương mại điện tử tại Việt Nam.',
  },
  en: {
    title: `${BRAND.name} - Professional AI Video Creation Platform`,
    description:
      'Professional AI video platform for content creators, e-commerce brands and marketing agencies. Create cinematic short videos, images and lookbooks from text prompts and reference images.',
    keywords: HOME_KEYWORDS.en,
    appDescription:
      'Cinematic AI short-video platform for content creators and e-commerce businesses in Vietnam and beyond.',
  },
} as const;

export async function generateMetadata(): Promise<Metadata> {
  const en = (await getLocale()) === 'en';
  const copy = en ? SITE_COPY.en : SITE_COPY.vi;
  return {
    metadataBase: new URL(env.APP_URL),
    title: copy.title,
    description: copy.description,
    keywords: [...copy.keywords],
    applicationName: BRAND.name,
    authors: [{ name: BRAND.companyName }],
    icons: {
      icon: [
        { url: '/favicon.ico', sizes: '48x48' },
        { url: '/icon.png', type: 'image/png', sizes: '192x192' },
        { url: '/brand/favicon-96.png', type: 'image/png', sizes: '96x96' },
        { url: '/brand/favicon-144.png', type: 'image/png', sizes: '144x144' },
      ],
      apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
    },
    openGraph: {
      title: copy.title,
      description: copy.description,
      type: 'website',
      locale: en ? 'en_US' : 'vi_VN',
      alternateLocale: en ? ['vi_VN'] : ['en_US'],
      siteName: BRAND.name,
    },
    twitter: {
      card: 'summary_large_image',
      title: copy.title,
      description: copy.description,
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  // Nonce CSP do middleware sinh cho từng yêu cầu; script inline không mang nonce này sẽ bị trình duyệt chặn.
  const nonce = (await headers()).get('x-nonce') ?? undefined;

  const copy = locale === 'en' ? SITE_COPY.en : SITE_COPY.vi;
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
        alternateName: BRAND_ALIASES,
        url: base,
        logo: { '@type': 'ImageObject', url: `${base}/brand/logo-square.png`, width: 512, height: 512 },
        image: `${base}/brand/logo-square.png`,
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
        alternateName: BRAND_ALIASES,
        description: copy.description,
        inLanguage: locale === 'en' ? 'en-US' : 'vi-VN',
        publisher: { '@id': `${base}/#organization` },
      },
      {
        '@type': 'SoftwareApplication',
        name: BRAND.name,
        url: base,
        operatingSystem: 'Web, Windows',
        applicationCategory: 'MultimediaApplication',
        alternateName: BRAND_ALIASES,
        keywords: locale === 'en' ? HOME_KEYWORDS.en.join(', ') : HOME_KEYWORDS.vi.join(', '),
        inLanguage: locale === 'en' ? 'en-US' : 'vi-VN',
        offers: [
          {
            '@type': 'Offer',
            name: locale === 'en' ? 'Free plan' : 'Gói miễn phí',
            price: '0',
            priceCurrency: 'VND',
          },
          {
            '@type': 'Offer',
            price: String(lowestPrice),
            priceCurrency: 'VND',
          },
        ],
        description: copy.appDescription,
        publisher: { '@id': `${base}/#organization` },
      },
    ],
  };

  return (
    // translate="no": trình duyệt không tự dịch chữ Việt, tránh thay đổi DOM làm lệch hydration
    <html lang={locale} translate="no" className={`scroll-smooth ${manrope.variable} ${inter.variable}`}>
      <head>
        <meta name="google" content="notranslate" />
        {/* Khởi tạo dataLayer trước khi GTM tải (mã từ Google Tag Manager) */}
        <Script id="gtm-init" strategy="beforeInteractive" nonce={nonce}>
          {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', wait_for_update: 500 });
gtag('js', new Date());`}
        </Script>
      </head>
      <body suppressHydrationWarning className="bg-[#0B1220] text-[#F8FAFC] antialiased">
        {/* Google Tag Manager GTM-THN2FC77: component chính thức, xử lý đúng script và noscript */}
        <GoogleTagManager gtmId="GTM-THN2FC77" nonce={nonce} />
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
