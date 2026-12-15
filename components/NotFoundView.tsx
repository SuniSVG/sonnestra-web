'use client';

import React from 'react';
import Link from '@/components/i18n/LocalizedLink';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { ArrowLeft, Film } from 'lucide-react';
import { pick } from '@/lib/i18n/pick';

/** Giao diện 404. Là client component vì dùng hook useLocale; trang server chỉ giữ metadata. */
export default function NotFoundView() {
  const locale = useLocale();
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));
  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-[#121B2E] border border-[#26324D] rounded-2xl p-8 text-center space-y-4 shadow-xl">
          <div className="w-12 h-12 rounded-xl bg-[#1A2540] text-[#FF9F1C] flex items-center justify-center mx-auto">
            <Film className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-[#F8FAFC]">{v('404 - Không tìm thấy trang', '404 - Page not found')}</h1>
          <p className="text-xs text-[#94A3B8]">
            {v('Trang bạn đang tìm kiếm không tồn tại hoặc đã được chuyển sang địa chỉ khác.', 'The page you are looking for does not exist or has been moved.')}
          </p>
          <div className="pt-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2 bg-[#FF9F1C] text-[#0B1220] px-6 py-2.5 rounded-full font-bold text-xs"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{v('Về trang chủ', 'Back to home')}</span>
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
