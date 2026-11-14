'use client';

import React, { useEffect, useState } from 'react';
import { Users, Upload, Coins, Sparkles } from 'lucide-react';
import Navbar from '@/components/Navbar';
import AuthGate from '@/components/AuthGate';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { UGC_TOKENS_PER_5S, ugcCreditCost } from '@/config/pricing';

const MAX_SCRIPT = 1000;
const UGC_SECONDS = [5, 10, 15, 20, 25, 30] as const;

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
        <UgcStudio />
      </AuthGate>
    </>
  );
}

/** Giao diện AI UGC. Chưa có chức năng tạo: nút chỉ hiển thị và bị khóa. */
function UgcStudio() {
  const en = useLocale() === 'en';
  const v = (vi: string, e: string) => (en ? e : vi);
  const [script, setScript] = useState('');
  const [seconds, setSeconds] = useState<number>(5);

  // Nhận nội dung từ trang Studio (?prompt=...), chỉ đọc sau khi mount để tránh lệch hydrate
  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get('prompt');
    if (p) setScript(p.slice(0, MAX_SCRIPT));
  }, []);

  const cost = ugcCreditCost(seconds);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-8">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#34D399]">AI UGC</p>
        <h1 className="text-3xl font-extrabold tracking-tight">
          {v('Video UGC bằng AI', 'AI UGC video')}
        </h1>
        <p className="text-sm text-[#94A3B8]">
          {v(
            'Tạo video giới thiệu sản phẩm kiểu người dùng thật, từ ảnh sản phẩm và lời thoại.',
            'Create user-style product videos from a product photo and a script.'
          )}
        </p>
      </header>

      <section className="rounded-2xl border border-[#26324D] bg-[#111A2D] p-5 space-y-6">
        <div className="space-y-2">
          <h2 className="text-sm font-semibold">{v('1. Ảnh sản phẩm hoặc người mẫu', '1. Product or model photo')}</h2>
          <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#26324D] bg-[#0A0F1A] p-8 text-center text-sm text-[#64748B]">
            <Upload className="w-5 h-5" />
            <span>{v('Tải ảnh lên (đang phát triển)', 'Upload image (coming soon)')}</span>
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-sm font-semibold">{v('2. Lời thoại hoặc kịch bản', '2. Script or dialogue')}</h2>
          <textarea
            value={script}
            onChange={(e) => setScript(e.target.value)}
            maxLength={MAX_SCRIPT}
            rows={4}
            placeholder={v('Người mẫu giới thiệu sản phẩm và nói cảm nhận…', 'The model introduces the product and shares a review…')}
            className="w-full resize-none rounded-xl border border-[#26324D] bg-[#0A0F1A] p-3 text-sm leading-relaxed placeholder:text-[#475569] focus:border-[#34D399] focus:outline-none focus:ring-2 focus:ring-[#34D399]/20"
          />
        </div>

        <div className="space-y-2">
          <h2 className="text-sm font-semibold">{v('3. Thời lượng', '3. Duration')}</h2>
          <div role="radiogroup" aria-label={v('Thời lượng video', 'Video duration')} className="flex flex-wrap gap-2">
            {UGC_SECONDS.map((s) => {
              const active = s === seconds;
              return (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSeconds(s)}
                  className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-[#34D399] bg-[#34D399]/10 text-[#F8FAFC]'
                      : 'border-[#26324D] text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {s} {v('giây', 's')}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1E293B] pt-4">
          <div className="flex items-center gap-2 text-sm text-[#CBD5E1]">
            <Coins className="w-4 h-4 text-[#FF9F1C]" />
            <span>
              {UGC_TOKENS_PER_5S} token / 5 {v('giây video', 'seconds of video')} ·{' '}
              {v(`${seconds} giây: ${cost} token`, `${seconds}s: ${cost} tokens`)}
            </span>
          </div>
          <button
            type="button"
            disabled
            title={v('Sắp có', 'Coming soon')}
            className="btn-primary btn-sm gap-2 disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {v('Tạo video UGC (sắp có)', 'Create UGC video (coming soon)')}
          </button>
        </div>
      </section>

      <p className="flex items-center gap-2 text-xs text-[#64748B]">
        <Users className="w-3.5 h-3.5" />
        {v('Tính năng đang hoàn thiện. Trang này hiện chỉ xem trước giao diện và mức giá.', 'This feature is in progress. This page currently previews the interface and pricing only.')}
      </p>
    </div>
  );
}
