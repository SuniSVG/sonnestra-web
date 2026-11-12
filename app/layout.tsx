import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';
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

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: BRAND.name,
    operatingSystem: 'All',
    applicationCategory: 'MultimediaApplication',
    offers: {
      '@type': 'Offer',
      price: '99000',
      priceCurrency: 'VND',
    },
    description:
      'Nền tảng tạo video ngắn AI chuẩn điện ảnh cho nhà sáng tạo nội dung và doanh nghiệp thương mại điện tử tại Việt Nam.',
  };

  return (
    <html lang="vi" className="scroll-smooth">
      <head>
        {/* Google Tag Manager: GTM-THN2FC77 */}
        <Script
          id="gtm-loader"
          strategy="beforeInteractive"
          src="https://www.googletagmanager.com/gtm.js?id=GTM-THN2FC77"
        />
        <Script id="gtm-init" strategy="beforeInteractive">
          {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`}
        </Script>
      </head>
      <body suppressHydrationWarning className="bg-[#0B1220] text-[#F8FAFC] antialiased">
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-THN2FC77"
            height="0"
            width="0"
            style={{ display: 'none', visibility: 'hidden' }}
          />
        </noscript>
        <Script
          id="json-ld-schema"
          type="application/ld+json"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}
