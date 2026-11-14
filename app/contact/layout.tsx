import type { Metadata } from 'next';
import { withSeo } from '@/lib/seo/meta';
import { getLocale } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const en = (await getLocale()) === 'en';
  return withSeo({
    title: en ? 'Contact SONNESTRA' : 'Liên hệ SONNESTRA',
    description: en
      ? 'Contact SONNESTRA support about credits, technical issues or business partnerships.'
      : 'Liên hệ SONNESTRA về credit, sự cố kỹ thuật hoặc hợp tác doanh nghiệp.',
  }, '/contact', en);
}

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
