'use client';

import React, { useEffect } from 'react';
import Link from '@/components/i18n/LocalizedLink';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { AlertTriangle, RefreshCcw, Home } from 'lucide-react';
import { pick } from '@/lib/i18n/pick';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const locale = useLocale();
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));
  useEffect(() => {
    console.error('[Application Error Boundary]', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-[#121B2E] border border-[#F87171]/40 rounded-2xl p-8 text-center space-y-5 shadow-2xl">
          <div className="w-14 h-14 rounded-full bg-[#F87171]/15 text-[#F87171] flex items-center justify-center mx-auto">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-[#F87171]">{v('Đã có lỗi xảy ra', 'Something went wrong')}</h1>
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              {v('Hệ thống gặp sự cố tạm thời khi xử lý yêu cầu của bạn. Bạn có thể thử tải lại trang hoặc quay về trang chủ.', 'The system ran into a temporary problem while handling your request. You can reload the page or go back to the home page.')}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              onClick={() => reset()}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#FF9F1C] hover:bg-[#FFB347] text-[#0B1220] px-5 py-2.5 rounded-full font-bold text-xs shadow-md transition-all"
            >
              <RefreshCcw className="w-4 h-4" />
              <span>{v('Thử lại', 'Try again')}</span>
            </button>
            <Link
              href="/"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#1A2540] hover:bg-[#26324D] text-[#F8FAFC] px-5 py-2.5 rounded-full font-semibold text-xs border border-[#26324D] transition-colors"
            >
              <Home className="w-4 h-4" />
              <span>{v('Về trang chủ', 'Back to home')}</span>
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
