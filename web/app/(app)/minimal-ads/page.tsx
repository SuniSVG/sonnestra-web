import type { Metadata } from 'next';
import MinimalAdsStudio from '@/components/minimal-ads/MinimalAdsStudio';
import { getLocale } from '@/lib/i18n/server';
import { pick } from '@/lib/i18n/pick';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return {
    title: 'Minimal Ads',
    description: pick(locale, { en: 'Turn product photos into short minimal ads with a VieNeu voice-over and subtitles.', vi: 'Biến ảnh sản phẩm thành quảng cáo ngắn tối giản, có giọng đọc VieNeu và phụ đề.' }),
    robots: { index: false, follow: false },
  };
}

export default function MinimalAdsPage() {
  return <MinimalAdsStudio />;
}
