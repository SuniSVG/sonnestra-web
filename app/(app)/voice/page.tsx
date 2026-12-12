import type { Metadata } from 'next';
import { pageSeo } from '@/lib/seo/pages';
import Navbar from '@/components/Navbar';
import VoiceStudio from '@/components/voice/VoiceStudio';
import { getLocale } from '@/lib/i18n/server';
import Breadcrumbs from '@/components/seo/Breadcrumbs';
import { siteOrigin } from '@/lib/seo/site';

export async function generateMetadata(): Promise<Metadata> {
  return pageSeo('voice', await getLocale());
}

export default async function VoicePage() {
  const en = (await getLocale()) !== 'vi';
  return (
    <>
      <Navbar />
      <Breadcrumbs items={[{ label: en ? 'Voice' : 'Giọng nói', path: '/voice' }]} origin={siteOrigin()} />
      <VoiceStudio />
    </>
  );
}
