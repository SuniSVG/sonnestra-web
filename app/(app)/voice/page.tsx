import type { Metadata } from 'next';
import { withSeo } from '@/lib/seo/meta';
import Navbar from '@/components/Navbar';
import VoiceStudio from '@/components/voice/VoiceStudio';
import { getLocale } from '@/lib/i18n/server';
import Breadcrumbs from '@/components/seo/Breadcrumbs';
import { siteOrigin } from '@/lib/seo/site';

export async function generateMetadata(): Promise<Metadata> {
  const en = (await getLocale()) === 'en';
  return withSeo({
    title: en ? 'Vietnamese Text-to-Speech' : 'Giọng đọc tiếng Việt',
    description: en
      ? 'Generate Vietnamese voice-overs with VieNeu-TTS directly in your browser and download a WAV file.'
      : 'Tạo giọng đọc tiếng Việt VieNeu-TTS ngay trên trình duyệt và tải về file WAV.',
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 } },
  }, '/voice', en);
}

export default async function VoicePage() {
  const en = (await getLocale()) === 'en';
  return (
    <>
      <Navbar />
      <Breadcrumbs items={[{ label: en ? 'Voice' : 'Giọng nói', path: '/voice' }]} origin={siteOrigin()} />
      <VoiceStudio />
    </>
  );
}
