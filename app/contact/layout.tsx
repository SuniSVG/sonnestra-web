import type { Metadata } from 'next';
import { withSeo } from '@/lib/seo/meta';
import { getLocale } from '@/lib/i18n/server';
import { breadcrumbJsonLd } from '@/lib/seo/breadcrumb';
import { siteOrigin } from '@/lib/seo/site';

export async function generateMetadata(): Promise<Metadata> {
  const en = (await getLocale()) === 'en';
  return withSeo({
    title: en ? 'Contact SONNESTRA' : 'Liên hệ SONNESTRA',
    description: en
      ? 'Contact SONNESTRA support about credits, technical issues or business partnerships.'
      : 'Liên hệ SONNESTRA về credit, sự cố kỹ thuật hoặc hợp tác doanh nghiệp.',
  }, '/contact', en ? 'en' : 'vi');
}

export default async function ContactLayout({ children }: { children: React.ReactNode }) {
  const en = (await getLocale()) === 'en';
  const ld = breadcrumbJsonLd(siteOrigin(), en ? 'en' : 'vi', [{ label: en ? 'Contact' : 'Liên hệ', path: '/contact' }]);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      {children}
    </>
  );
}
