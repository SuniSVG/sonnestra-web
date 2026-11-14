'use client';

import React from 'react';
import { Users, Coins } from 'lucide-react';
import Navbar from '@/components/Navbar';
import AuthGate from '@/components/AuthGate';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { UGC_TOKENS_PER_5S, ugcCreditCost } from '@/config/pricing';
import UgcStudio from '@/components/ugc/UgcStudio';

export default function UgcPage() {
  const en = useLocale() === 'en';
  return (
    <>
      <Navbar />
      <AuthGate
        next="/ugc"
        title="AI UGC"
        description={en ? 'Sign in to create AI UGC videos.' : 'Đăng nhập để tạo video UGC bằng AI.'}
      >
        <UgcPanel en={en} />
      </AuthGate>
    </>
  );
}

function UgcPanel({ en }: { en: boolean }) {
  const v = (vi: string, e: string) => (en ? e : vi);
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 space-y-8">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#34D399]">AI UGC</p>
        <h1 className="text-3xl font-extrabold tracking-tight">{v('Bảng điều khiển video UGC', 'AI UGC control panel')}</h1>
        <p className="text-sm text-[#94A3B8]">
          {v(
            'Chọn prompt, xem trước cảnh và chuyển cảnh, rồi gửi việc tạo video lên VPS.',
            'Pick prompts, preview scenes and transitions, then send render jobs to the VPS.'
          )}
        </p>
        <p className="flex items-center gap-2 text-xs text-[#64748B]">
          <Coins className="w-3.5 h-3.5 text-[#FF9F1C]" />
          {UGC_TOKENS_PER_5S} token / 5 {v('giây', 'seconds')} · 15s: {ugcCreditCost(15)} token · {v('Chưa tính phí trong bản này', 'Not charged in this version')}
        </p>
      </header>
      <UgcStudio en={en} />
      <p className="flex items-center gap-2 text-xs text-[#64748B]">
        <Users className="w-3.5 h-3.5" />
        {v('Việc gửi VPS hiện chỉ dành cho quản trị viên.', 'Sending to the VPS is currently admin-only.')}
      </p>
    </div>
  );
}
