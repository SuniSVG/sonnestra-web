'use client';

import React from 'react';
import Link from 'next/link';
import { Coins } from 'lucide-react';
import { ProgressBar } from '@/components/tokens/ProgressBar';
import type { PlanBreakdown } from '@/lib/tokens/types';

/**
 * Khối token trên thanh điều hướng: số dư và tiến độ gói.
 * Đầy đủ từ xl; từ lg đến xl và trên điện thoại chỉ hiện số dư và một thanh gọn.
 */
export default function TokenMeter({ balance, plan }: { balance: number; plan: PlanBreakdown | null }) {
  const href = plan ? '/profile#goi-token' : '/pricing#goi-thanh-vien';
  const tip = plan
    ? `${plan.name}: còn ${plan.days_left} ngày · token gói ${plan.period_remaining.toLocaleString('vi-VN')}/${plan.planned_total.toLocaleString('vi-VN')} · hồi hôm nay +${plan.regen_today.toLocaleString('vi-VN')}`
    : 'Chưa có gói thành viên. Nhấn để xem gói.';

  const tokenBar = plan ? (
    <ProgressBar value={plan.period_remaining} max={plan.planned_total} tone="amber" />
  ) : null;

  return (
    <>
      <Link
        href={href}
        title={tip}
        aria-label={tip}
        className="hidden xl:flex items-center gap-3 bg-[#121B2E] hover:bg-[#1A2540] border border-[#26324D] rounded-2xl px-3 py-2 min-w-[220px] transition-colors"
      >
        <span className="w-8 h-8 rounded-xl bg-[#FF9F1C]/10 text-[#FF9F1C] flex items-center justify-center shrink-0">
          <Coins className="w-4 h-4" />
        </span>
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-bold text-[#FF9F1C] tabular-nums">{balance.toLocaleString('vi-VN')}</span>
            <span className="text-[10px] uppercase tracking-wider text-[#94A3B8] truncate">
              {plan ? plan.name : 'token'}
            </span>
          </div>
          {plan ? (
            <>
              <ProgressBar value={plan.period_remaining} max={plan.planned_total} tone="amber" label="Token gói" />
              <ProgressBar value={plan.days_left} max={plan.period_days} tone="emerald" label={`Còn ${plan.days_left} ngày`} />
            </>
          ) : (
            <p className="text-[11px] text-[#64748B]">Chưa có gói thành viên</p>
          )}
        </div>
      </Link>

      <Link
        href={href}
        title={tip}
        aria-label={tip}
        className="flex xl:hidden items-center gap-2 bg-[#121B2E] hover:bg-[#1A2540] border border-[#26324D] px-3 py-1.5 rounded-full text-sm transition-colors"
      >
        <Coins className="w-4 h-4 text-[#FF9F1C]" />
        <span className="font-semibold text-[#FF9F1C] tabular-nums">{balance.toLocaleString('vi-VN')}</span>
        {tokenBar && <div className="w-14 hidden sm:block">{tokenBar}</div>}
      </Link>
    </>
  );
}
