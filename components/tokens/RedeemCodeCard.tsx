'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from '@/components/i18n/LocalizedLink';
import { CheckCircle2, Gift, Info, Loader2, ShieldAlert } from 'lucide-react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { emitCredits } from '@/lib/credits-events';
import { normalizeRedeemCode, redeemMessage, type RedeemResult } from '@/lib/redeem/format';

interface Overview {
  hasPurchased: boolean;
  history: { tokens: number; created_at: string }[];
}

type Notice = { tone: 'success' | 'error'; text: string } | null;

/** Ô nhập mã nhận token. `onRedeemed` để trang cha tải lại số dư và lịch sử token. */
export default function RedeemCodeCard({ onRedeemed }: { onRedeemed?: () => void }) {
  const en = useLocale() === 'en';
  const v = (vi: string, e: string) => (en ? e : vi);
  const loc = en ? 'en-US' : 'vi-VN';

  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [overview, setOverview] = useState<Overview | null>(null);
  // Khóa tạm (nhập sai nhiều, quá giới hạn): giữ mốc thời gian mở khóa để đếm ngược
  const [blockedUntil, setBlockedUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const inputRef = useRef<HTMLInputElement>(null);

  const loadOverview = useCallback(async () => {
    try {
      const res = await fetch('/api/redeem', { cache: 'no-store' });
      if (!res.ok) return;
      const body = (await res.json()) as Overview;
      setOverview({ hasPurchased: body.hasPurchased, history: body.history ?? [] });
    } catch {
      // Không tải được phần gợi ý thì ô nhập vẫn dùng bình thường
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  // Đồng hồ đếm ngược chỉ chạy khi đang bị khóa
  useEffect(() => {
    if (blockedUntil === null) return;
    setNow(Date.now());
    const t = window.setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= blockedUntil) {
        setBlockedUntil(null);
        setNotice(null);
      }
    }, 1000);
    return () => window.clearInterval(t);
  }, [blockedUntil]);

  const secondsLeft = blockedUntil === null ? 0 : Math.max(0, Math.ceil((blockedUntil - now) / 1000));
  const blocked = secondsLeft > 0;
  const normalized = normalizeRedeemCode(code);
  const canSubmit = normalized.length >= 4 && !busy && !blocked;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch('/api/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: normalized }),
      });
      const body = await res.json().catch(() => null);

      if (res.ok && body?.success) {
        const result: RedeemResult = { status: 'ok', tokens: body.tokens, new_balance: body.newBalance };
        setNotice({ tone: 'success', text: redeemMessage(result, en) });
        setCode('');
        if (typeof body.newBalance === 'number') emitCredits(body.newBalance);
        void loadOverview();
        onRedeemed?.();
        return;
      }

      const result = body?.result as RedeemResult | undefined;
      if (result) {
        setNotice({ tone: 'error', text: redeemMessage(result, en) });
        const wait = result.retry_after_seconds;
        if ((result.status === 'locked' || result.status === 'rate_limited') && wait) {
          setBlockedUntil(Date.now() + wait * 1000);
        }
      } else {
        // Lỗi không qua hàm nhập mã (chưa đăng nhập, email chưa xác nhận, quá nhanh, máy chủ lỗi...)
        const retry = Number(res.headers.get('Retry-After'));
        if (res.status === 429 && retry > 0) setBlockedUntil(Date.now() + retry * 1000);
        setNotice({
          tone: 'error',
          text: body?.error?.message ?? v('Không nhập được mã. Vui lòng thử lại.', 'Could not redeem the code. Please try again.'),
        });
      }
      inputRef.current?.focus();
    } catch {
      setNotice({ tone: 'error', text: v('Lỗi kết nối. Vui lòng thử lại.', 'Connection error. Please try again.') });
    } finally {
      setBusy(false);
    }
  }

  const waitLabel =
    secondsLeft >= 60
      ? `${Math.ceil(secondsLeft / 60)} ${v('phút', 'min')}`
      : `${secondsLeft} ${v('giây', 'sec')}`;

  return (
    <section id="nhap-ma" className="glass rounded-3xl p-6 sm:p-8 scroll-mt-24 space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#FF9F1C]/10 text-[#FF9F1C] flex items-center justify-center shrink-0">
          <Gift className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold">{v('Nhập mã nhận token', 'Redeem a code for tokens')}</h2>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            {v('Có mã quà tặng? Nhập vào đây, token được cộng ngay.', 'Have a gift code? Enter it here and tokens are added instantly.')}
          </p>
        </div>
      </div>

      <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row" noValidate>
        <label htmlFor="redeem-code" className="sr-only">
          {v('Mã quà tặng', 'Gift code')}
        </label>
        <input
          id="redeem-code"
          ref={inputRef}
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-\s]/g, ''))}
          placeholder="XXXX-XXXX"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={40}
          disabled={busy || blocked}
          aria-describedby="redeem-note"
          className="flex-1 rounded-xl border border-[#26324D] bg-[#0B1220]/60 px-4 py-3 font-mono text-base tracking-wider text-[#F8FAFC] placeholder:text-[#475569] focus:outline-none focus:border-[#FF9F1C] disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={!canSubmit}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF9F1C] px-6 py-3 text-sm font-bold text-[#0B1220] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {busy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />}
          {blocked ? `${v('Thử lại sau', 'Retry in')} ${waitLabel}` : v('Nhận token', 'Redeem')}
        </button>
      </form>

      <div role="status" aria-live="polite" className="min-h-[1.25rem]">
        {notice && (
          <p
            className={`flex items-start gap-2 text-sm ${notice.tone === 'success' ? 'text-[#34D399]' : 'text-[#F87171]'}`}
          >
            {notice.tone === 'success' ? (
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" aria-hidden />
            ) : (
              <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" aria-hidden />
            )}
            <span>{notice.text}</span>
          </p>
        )}
      </div>

      <div id="redeem-note" className="flex items-start gap-2 rounded-2xl border border-[#26324D] bg-[#0B1220]/50 p-4 text-xs text-[#94A3B8]">
        <Info className="w-4 h-4 mt-0.5 shrink-0 text-[#60A5FA]" aria-hidden />
        <div className="space-y-1">
          <p>
            {v(
              'Mỗi mã chỉ dùng được 1 lần cho mỗi tài khoản. Nhiều mã chỉ dành cho khách đã từng mua hàng.',
              'Each code can be used once per account. Many codes are only for customers who have purchased before.'
            )}
          </p>
          <p>
            {v(
              'Nhập sai nhiều lần sẽ bị khóa tạm thời. Hãy kiểm tra kỹ mã trước khi nhập.',
              'Too many wrong attempts will lock entry for a while, so please double-check your code.'
            )}
          </p>
          {overview && !overview.hasPurchased && (
            <p className="text-[#FBBF24]">
              {v('Bạn chưa có đơn nào đã thanh toán. ', 'You have no paid orders yet. ')}
              <Link href="/pricing" className="underline underline-offset-2 hover:text-[#FDE68A]">
                {v('Xem bảng giá', 'See pricing')}
              </Link>
            </p>
          )}
        </div>
      </div>

      {overview && overview.history.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold text-[#94A3B8] mb-2">{v('Mã đã nhận gần đây', 'Recently redeemed')}</h3>
          <ul className="divide-y divide-[#26324D] text-sm">
            {overview.history.map((h, i) => (
              <li key={`${h.created_at}-${i}`} className="flex items-center justify-between py-2">
                <span className="text-[#CBD5E1]">
                  {new Date(h.created_at).toLocaleString(loc, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </span>
                <span className="font-semibold tabular-nums text-[#34D399]">+{h.tokens.toLocaleString(loc)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
