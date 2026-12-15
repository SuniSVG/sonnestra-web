import type { Metadata } from 'next';
import { Inter, Manrope } from 'next/font/google';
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
import { BRAND } from '@/config/brand';
import { CREDIT_PACKS } from '@/config/pricing';
import { env } from '@/lib/env';

/** MĂ´ táº£ á»©ng dá»¥ng (dĂ¹ng trong JSON-LD SoftwareApplication), theo ba ngĂ´n ngá»¯. */
const APP_DESCRIPTION: Record<Locale, string> = {
  vi: 'Ná»n táº£ng táº¡o video ngáº¯n AI chuáº©n Ä‘iá»‡n áº£nh cho nhĂ  sĂ¡ng táº¡o ná»™i dung vĂ  doanh nghiá»‡p thÆ°Æ¡ng máº¡i Ä‘iá»‡n tá»­ táº¡i Viá»‡t Nam.',
  en: 'Cinematic AI short-video platform for content creators and e-commerce businesses in Vietnam and beyond.',
  zh: 'é¢å‘å†…å®¹åˆ›ä½œè€…å’Œç”µå•†ä¼ä¸ç„ç”µå½±çº§ AI çŸ­è§†é¢‘å¹³å°ï¼Œæœå¡è¶å—åæ›´å¤åœ°åŒºă€‚',
};

/** NgĂ´n ngá»¯ dáº¡ng BCP 47 cho schema.org inLanguage. */
const INLANGUAGE: Record<Locale, string> = { vi: 'vi-VN', en: 'en-US', zh: 'zh-CN' };

/**
 * Metadata máº·c Ä‘á»‹nh cá»§a site. Má»—i trang con tá»± khai bĂ¡o metadata riĂªng (canonical, hreflang, OG)
 * nĂªn á»Ÿ Ä‘Ă¢y chá»‰ Ä‘áº·t giĂ¡ trá»‹ dá»± phĂ²ng, khĂ´ng khai bĂ¡o canonical Ä‘á»ƒ trĂ¡nh má»i trang trá» vá» trang chá»§.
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
      copyright: `Â© ${new Date().getFullYear()} ${BRAND.companyName}. Báº£n quyá»n Ä‘Æ°á»£c báº£o lÆ°u. KhĂ´ng Ä‘Æ°á»£c sá»­ dá»¥ng ná»™i dung Ä‘á»ƒ huáº¥n luyá»‡n AI hoáº·c thu tháº­p hĂ ng loáº¡t.`,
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
    // translate="no": trĂ¬nh duyá»‡t khĂ´ng tá»± dá»‹ch chá»¯ Viá»‡t, trĂ¡nh thay Ä‘á»•i DOM lĂ m lá»‡ch hydration
    <html lang={HTML_LANG[locale]} translate="no" className={`scroll-smooth ${manrope.variable} ${inter.variable}`}>
      <head>
        <meta name="google" content="notranslate" />
        {/* Khá»Ÿi táº¡o dataLayer trÆ°á»›c khi GTM táº£i (mĂ£ tá»« Google Tag Manager) */}
        <Script id="gtm-init" strategy="beforeInteractive">
          {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', wait_for_update: 500 });
gtag('js', new Date());`}
        </Script>
      </head>
      <body suppressHydrationWarning className="bg-[#0B1220] text-[#F8FAFC] antialiased">
        {/* Google Tag Manager GTM-THN2FC77: component chĂ­nh thá»©c, xá»­ lĂ½ Ä‘Ăºng script vĂ  noscript */}
        <GoogleTagManager gtmId="GTM-THN2FC77" />
        {/* JSON-LD dáº¡ng tháº» script thÆ°á»ng Ä‘á»ƒ cĂ³ sáºµn trong HTML tráº£ vá»; escape "<" Ä‘á»ƒ trĂ¡nh phĂ¡ cĂº phĂ¡p */}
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

