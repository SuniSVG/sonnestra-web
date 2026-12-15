import React from 'react';
import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Breadcrumbs from '@/components/seo/Breadcrumbs';
import ImageCompressor from '@/components/tools/ImageCompressor';
import { getLocale } from '@/lib/i18n/server';
import { pageSeo } from '@/lib/seo/pages';
import { siteOrigin } from '@/lib/seo/site';
import { jsonLdString } from '@/lib/seo/json-ld';
import { serviceJsonLd } from '@/lib/seo/services';
import { pick } from '@/lib/i18n/pick';

export async function generateMetadata(): Promise<Metadata> {
  return pageSeo('imageCompressor', await getLocale());
}

export default async function ImageCompressorPage() {
  const locale = await getLocale();
  
  const crumb = pick(locale, { en: 'Image compressor', vi: 'Nén ảnh' });
  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />
      <Breadcrumbs items={[{ label: crumb, path: '/image-compressor' }]} origin={siteOrigin()} />
      <main className="flex-1">
        <header className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-6">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            {pick(locale, { en: 'Free Image Compressor & Converter', vi: 'Nén & đổi định dạng ảnh miễn phí' })}
          </h1>
          <p className="mt-3 text-[#CBD5E1] max-w-2xl">
            {pick(locale, { en: 'Compress JPG, PNG and WEBP images, convert them to WEBP, JPG or PNG, and resize the longest side. No sign-up, no upload, no credits.', vi: 'Nén ảnh JPG, PNG, WEBP; đổi sang WEBP, JPG hoặc PNG; thu nhỏ cạnh dài nhất. Không cần đăng ký, không tải ảnh lên, không tốn credit.' })}
          </p>
        </header>
        <ImageCompressor />
      </main>
      <Footer />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString(serviceJsonLd('free-image-compressor', locale, siteOrigin())) }}
      />
    </div>
  );
}
