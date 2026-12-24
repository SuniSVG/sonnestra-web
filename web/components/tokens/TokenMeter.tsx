'use client';

import React from 'react';
import Link from '@/components/i18n/LocalizedLink';
import { Coins } from 'lucide-react';
import { tokenMeterModel } from '@/lib/tokens/meter';
import { useLocale } from '@/components/i18n/LocaleProvider';
import type { PlanBreakdown } from '@/lib/tokens/types';
import { pick } from '@/lib/i18n/pick';

/**
 * Khối token trên thanh điều hướng. Cao đúng h-12 để vừa trong thanh h-16 và khớp khung chờ.
 * Đầy đủ từ xl; dưới xl chỉ hiện số dư và một thanh mảnh.
 */
export default function TokenMeter({
  balance,
  plan,
  permanent,
}: {
  balance: number;
  plan: PlanBreakdown | null;
  permanent: number | null;
}) {
  const locale = useLocale();
  const href = plan ? '/profile#goi-token' : '/pricing#goi-thanh-vien';
  const model = tokenMeterModel(balance, plan, permanent, locale);
  const fmt = (n: number) => n.toLocaleString(pick(locale, { en: 'en-US', vi: 'vi-VN' }));

  const bar =
    model.percent !== null ? (
      <div
        role="progressbar"
        aria-label={pick(locale, { en: 'Share of plan tokens remaining', vi: 'Tỷ lệ token gói còn lại' })}
        aria-valuenow={model.percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-1 w-full rounded-full bg-[#1A2540] overflow-hidden"
      >
        <div className="h-full rounded-full bg-[#FFA51E] transition-all duration-500" style={{ width: `${model.percent}%` }} />
      </div>
    ) : null;

  return (
    <>
      <Link
        href={href}
        title={model.tooltip}
        aria-label={model.tooltip}
        className="hidden xl:flex h-12 items-center gap-2.5 bg-[#121B2E] hover:bg-[#1A2540] border border-[#26324D] rounded-2xl px-2.5 w-[240px] transition-colors"
      >
        <span className="w-7 h-7 rounded-lg bg-[#FF9F1C]/10 text-[#FF9F1C] flex items-center justify-center shrink-0">
          <Coins className="w-3.5 h-3.5" />
        </span>
        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-baseline justify-between gap-2 leading-none">
            <span className="text-sm font-bold text-[#FF9F1C] tabular-nums">{fmt(balance)}</span>
            <span className="text-[10px] uppercase tracking-wider text-[#94A3B8] truncate">
              {plan ? plan.name : pick(locale, { en: 'tokens', vi: 'token' })}
            </span>
          </div>
          <p className="text-[10px] leading-none text-[#94A3B8] tabular-nums truncate">{model.detail}</p>
          {bar}
        </div>
      </Link>

      <Link
        href={href}
        title={model.tooltip}
        aria-label={model.tooltip}
        className="flex xl:hidden items-center gap-2 bg-[#121B2E] hover:bg-[#1A2540] border border-[#26324D] px-3 py-1.5 rounded-full text-sm transition-colors"
      >
        <Coins className="w-4 h-4 text-[#FF9F1C]" />
        <span className="font-semibold text-[#FF9F1C] tabular-nums">{fmt(balance)}</span>
        {bar && <div className="w-14 hidden sm:block">{bar}</div>}
      </Link>
    </>
  );
}
