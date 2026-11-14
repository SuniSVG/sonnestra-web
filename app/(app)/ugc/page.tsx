'use client';

import React from 'react';
import { Users, Hammer } from 'lucide-react';
import Navbar from '@/components/Navbar';
import { useLocale } from '@/components/i18n/LocaleProvider';

export default function UgcPage() {
  const en = useLocale() === 'en';
  const v = (vi: string, e: string) => (en ? e : vi);
  return (
    <>
      <Navbar />
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-5 px-4 py-24 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#26324D] bg-[#111A2D]">
          <Hammer className="h-6 w-6 text-[#34D399]" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-widest text-[#34D399]">AI UGC</p>
        <h1 className="text-3xl font-extrabold tracking-tight">
          {v('Tính năng đang được phát triển', 'This feature is under development')}
        </h1>
        <p className="max-w-md text-sm leading-relaxed text-[#94A3B8]">
          {v(
            'Chúng tôi đang hoàn thiện AI UGC. Tính năng sẽ có mặt trong thời gian tới, và bạn sẽ được thông báo khi sẵn sàng.',
            'We are finishing AI UGC. It will be available soon, and we will let you know when it is ready.',
          )}
        </p>
        <span className="inline-flex items-center gap-2 text-xs text-[#64748B]">
          <Users className="h-3.5 w-3.5" />
          {v('Hiện chưa thu phí tính năng này.', 'This feature is not charged yet.')}
        </span>
      </div>
    </>
  );
}
