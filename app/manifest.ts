import type { MetadataRoute } from 'next';
import { BRAND } from '@/config/brand';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: BRAND.name,
    short_name: BRAND.name,
    description: 'AI cinematic video creation for creators and brands.',
    start_url: '/',
    display: 'standalone',
    background_color: '#0B1220',
    theme_color: '#0B1220',
    icons: [
      { src: '/icon.png', sizes: '192x192', type: 'image/png' },
      { src: '/brand/logo-square.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
  };
}
