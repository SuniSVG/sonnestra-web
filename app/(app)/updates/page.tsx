import React from 'react';
import { withSeo } from '@/lib/seo/meta';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ReleaseCard from '@/components/updates/ReleaseCard';
import { RELEASE_NOTES } from '@/config/updates';
import { getLocale } from '@/lib/i18n/server';
import type { Metadata } from 'next';
import Breadcrumbs from '@/components/seo/Breadcrumbs';
import { siteOrigin } from '@/lib/seo/site';

export async function generateMetadata(): Promise<Metadata> {
  const en = (await getLocale()) === 'en';
  return withSeo({
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 } },
    title: en ? 'Updates - SONNESTRA' : 'Cập nhật - SONNESTRA',
    description: en
      ? 'Change history and new features of SONNESTRA.'
      : 'Lịch sử thay đổi và tính năng mới của SONNESTRA.',
  }, '/updates', en);
}

// Định dạng cố định (không dùng toLocaleDateString) để server và trình duyệt cho cùng một kết quả
function formatDate(date: string | undefined, en: boolean) {
  if (!date) return en ? 'Earlier' : 'Bản trước';
  const [y, m, d] = date.split('-');
  return `${d}/${m}/${y}`;
}

export default async function UpdatesPage() {
  const en = (await getLocale()) === 'en';

  return (
    <div className="min-h-screen bg-[#0B101A] text-[#F1F5F9] flex flex-col">
      <Navbar />
      <Breadcrumbs items={[{ label: en ? 'Updates' : 'Cập nhật', path: '/updates' }]} origin={siteOrigin()} />

      <main className="flex-1">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <header className="text-center mb-14 animate-fade-up">
            <h1 className="text-[36px] sm:text-[40px] font-bold tracking-tight leading-tight">
              {en ? 'Updates' : 'Cập nhật'}
            </h1>
            <p className="mt-3 text-[15px] text-[#94A3B8]">
              {en
                ? 'What has changed in SONNESTRA, from newest to oldest.'
                : 'Những gì đã thay đổi trong SONNESTRA, từ mới nhất đến cũ nhất.'}
            </p>
          </header>

          <ol className="relative border-l border-[#263449] ml-3 sm:ml-4 space-y-5">
            {RELEASE_NOTES.map((release, index) => (
              <ReleaseCard
                key={release.version}
                release={release}
                index={index}
                dateLabel={formatDate(release.date, en)}
              />
            ))}
          </ol>
        </div>
      </main>

      <Footer />
    </div>
  );
}
