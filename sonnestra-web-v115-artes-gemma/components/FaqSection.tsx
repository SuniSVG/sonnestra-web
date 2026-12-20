'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { FAQ_ITEMS_VI, FAQ_ITEMS_EN, FAQ_ITEMS_ZH } from '@/config/faq';
import { pick } from '@/lib/i18n/pick';

export default function FaqSection() {
  const locale = useLocale();
  const items = pick(locale, { en: FAQ_ITEMS_EN, vi: FAQ_ITEMS_VI, zh: FAQ_ITEMS_ZH });
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (idx: number) => {
    setOpenIndex(openIndex === idx ? null : idx);
  };

  return (
    <section id="faq" className="py-20 bg-[#0B1220] scroll-mt-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <span className="text-xs uppercase tracking-widest text-[#FF9F1C] font-bold bg-[#FF9F1C]/10 px-3 py-1 rounded-full border border-[#FF9F1C]/20">
            {pick(locale, { en: 'Questions & answers', vi: 'Hỏi đáp thắc mắc' })}
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] mt-3">
            {pick(locale, { en: 'Frequently asked questions', vi: 'Những câu hỏi thường gặp' })}
          </h2>
          <p className="text-[#94A3B8] text-sm sm:text-base mt-2">
            {pick(locale, { en: 'Everything you need to know about credits, refunds, video quality and payment methods.', vi: 'Mọi thông tin bạn cần biết về credit, hoàn tiền, chất lượng video và phương thức thanh toán.' })}
          </p>
        </div>

        <div className="space-y-3">
          {items.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={idx}
                className="bg-[#121B2E] border border-[#26324D] rounded-xl overflow-hidden transition-colors hover:border-[#3a4b73]"
              >
                <button
                  onClick={() => toggle(idx)}
                  className="w-full flex items-center justify-between p-5 text-left text-base font-semibold text-[#F8FAFC] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9F1C]"
                  aria-expanded={isOpen}
                >
                  <span className="pr-4">{item.q}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-[#FF9F1C] shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 pt-1 text-sm leading-relaxed text-[#94A3B8] border-t border-[#1A2540]">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
