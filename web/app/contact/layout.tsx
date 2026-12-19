import type { Metadata } from 'next';
import { withSeo } from '@/lib/seo/meta';
import { getLocale } from '@/lib/i18n/server';
import { breadcrumbJsonLd } from '@/lib/seo/breadcrumb';
import { siteOrigin } from '@/lib/seo/site';
import { pick } from '@/lib/i18n/pick';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return withSeo({
    title: pick(locale, { en: 'Contact SONNESTRA', vi: 'Liên hệ SONNESTRA' }),
    description: pick(locale, { en: 'Contact SONNESTRA support about credits, technical issues or business partnerships.', vi: 'Liên hệ SONNESTRA về credit, sự cố kỹ thuật hoặc hợp tác doanh nghiệp.' }),
  }, '/contact', pick(locale, { en: 'en', vi: 'vi' }));
}

export default async function ContactLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const ld = breadcrumbJsonLd(siteOrigin(), pick(locale, { en: 'en', vi: 'vi' }), [{ label: pick(locale, { en: 'Contact', vi: 'Liên hệ' }), path: '/contact' }]);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      {children}
    </>
  );
}
