import type { Metadata } from 'next';
import { pageSeo } from '@/lib/seo/pages';
import { getLocale } from '@/lib/i18n/server';
import PixelTool from '@/components/pixel/PixelTool';

export async function generateMetadata(): Promise<Metadata> {
  return pageSeo('pixelTool', await getLocale());
}

export default function PixelToolPage() {
  return <PixelTool />;
}
