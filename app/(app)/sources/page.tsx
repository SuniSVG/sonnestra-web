'use client';

import React, { Suspense } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AuthGate from '@/components/AuthGate';
import { useLocale } from '@/components/i18n/LocaleProvider';
import SourcesPanel from '@/components/sources/SourcesPanel';
import { pick } from '@/lib/i18n/pick';

export default function SourcesPage() {
  const locale = useLocale();
  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Suspense fallback={<div className="p-12 text-center text-[#94A3B8]">{pick(locale, { en: 'Loading...', vi: 'Đang tải...' })}</div>}>
          <AuthGate
            next="/sources"
            title={pick(locale, { en: 'Sign in to download sources', vi: 'Đăng nhập để tải nguồn' })}
            description={
              pick(locale, { en: 'Download videos from YouTube, Bilibili, TikTok or Douyin, for content you own or have permission to use.', vi: 'Tải video từ YouTube, Bilibili, TikTok hoặc Douyin, cho nội dung bạn sở hữu hoặc có quyền sử dụng.' })
            }
          >
            <SourcesPanel />
          </AuthGate>
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
