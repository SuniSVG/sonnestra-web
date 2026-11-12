'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { AlertTriangle, RefreshCcw, Home } from 'lucide-react';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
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
            <h1 className="text-xl font-bold text-[#F87171]">Đã có lỗi xảy ra</h1>
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              Hệ thống gặp sự cố tạm thời khi xử lý yêu cầu của bạn. Bạn có thể thử tải lại trang hoặc quay về trang chủ.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              onClick={() => reset()}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#FF9F1C] hover:bg-[#FFB347] text-[#0B1220] px-5 py-2.5 rounded-full font-bold text-xs shadow-md transition-all"
            >
              <RefreshCcw className="w-4 h-4" />
              <span>Thử lại</span>
            </button>
            <Link
              href="/"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#1A2540] hover:bg-[#26324D] text-[#F8FAFC] px-5 py-2.5 rounded-full font-semibold text-xs border border-[#26324D] transition-colors"
            >
              <Home className="w-4 h-4" />
              <span>Về trang chủ</span>
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
