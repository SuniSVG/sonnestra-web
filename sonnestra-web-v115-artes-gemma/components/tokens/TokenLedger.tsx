import React from 'react';
import { ArrowDownRight, ArrowUpRight, Receipt } from 'lucide-react';
import { ledgerLabel, type TokenLedgerEntry } from '@/lib/tokens/types';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { pick } from '@/lib/i18n/pick';

/** Lịch sử biến động token gần đây (sổ cái). */
export default function TokenLedger({ entries }: { entries: TokenLedgerEntry[] | null }) {
  const locale = useLocale();
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));
  const loc = pick(locale, { en: 'en-US', vi: 'vi-VN' });
  return (
    <section className="glass rounded-3xl p-6 sm:p-8 space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#A78BFA]/10 text-[#A78BFA] flex items-center justify-center shrink-0">
          <Receipt className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold">{v('Biến động token', 'Token activity')}</h2>
          <p className="text-xs text-[#94A3B8] mt-0.5">{v('12 giao dịch gần nhất, gồm nạp, hồi, hết hạn và tiêu dùng.', '12 most recent transactions, including top-ups, regeneration, expiry and usage.')}</p>
        </div>
      </div>

      {entries === null ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-12 rounded-2xl bg-[#1A2540]/60 animate-pulse" />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <p className="text-sm text-[#94A3B8] text-center py-6">{v('Chưa có biến động token nào.', 'No token activity yet.')}</p>
      ) : (
        <ul className="divide-y divide-[#26324D]">
          {entries.map((e) => {
            const up = e.delta > 0;
            return (
              <li key={e.id} className="flex items-center gap-3 py-3">
                <span
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                    up ? 'bg-[#34D399]/10 text-[#34D399]' : 'bg-[#F87171]/10 text-[#F87171]'
                  }`}
                >
                  {up ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm truncate">{ledgerLabel(e.reason, locale)}</p>
                  <p className="text-[11px] text-[#64748B]">
                    {new Date(e.created_at).toLocaleString(loc, {
                      day: '2-digit',
                      month: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                    {v(' · Số dư ', ' · Balance ')}
                    {e.balance_after.toLocaleString(loc)}
                  </p>
                </div>
                <span className={`text-sm font-semibold tabular-nums ${up ? 'text-[#34D399]' : 'text-[#F87171]'}`}>
                  {up ? '+' : ''}
                  {e.delta.toLocaleString(loc)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
