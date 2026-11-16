'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Check, Copy, Gift, Power, RefreshCw } from 'lucide-react';
import { CREDIT_PACKS } from '@/config/pricing';
import { formatRedeemCode } from '@/lib/redeem/format';
import type { RedeemCodeRow } from '@/lib/db/redeem';
import { useLocale } from '@/components/i18n/LocaleProvider';

interface Feedback {
  type: 'success' | 'error';
  text: string;
}

const INPUT =
  'w-full bg-[#0B1220] border border-[#26324D] rounded-lg px-3 py-2 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#FF9F1C]';
const LABEL = 'block text-[11px] font-medium text-[#94A3B8] mb-1';

/** Chuyển ô số của form thành số nguyên, rỗng = undefined. */
function intOrUndef(s: string): number | undefined {
  const t = s.trim();
  if (t === '') return undefined;
  const n = Number(t);
  return Number.isFinite(n) ? Math.trunc(n) : undefined;
}

/** Tóm tắt quy cách của một mã để admin liếc là hiểu. */
function describeRules(c: RedeemCodeRow, en: boolean): string[] {
  const nf = (n: number) => n.toLocaleString(en ? 'en-US' : 'vi-VN');
  const out: string[] = [];
  const orders = Math.max(c.min_paid_orders, c.require_purchase ? 1 : 0);
  if (orders > 0) out.push(en ? `≥ ${orders} paid order(s)` : `Đã mua ≥ ${orders} đơn`);
  if (c.min_paid_vnd > 0) out.push(en ? `Spent ≥ ${nf(c.min_paid_vnd)} VND` : `Tổng mua ≥ ${nf(c.min_paid_vnd)}đ`);
  if (c.allowed_pack_ids && c.allowed_pack_ids.length > 0) {
    const names = c.allowed_pack_ids.map((id) => CREDIT_PACKS.find((p) => p.id === id)?.name ?? id).join(', ');
    out.push(en ? `Bought: ${names}` : `Đã mua: ${names}`);
  }
  if (c.require_active_plan) out.push(en ? 'Active plan' : 'Có gói còn hạn');
  if (c.min_account_age_hours > 0) out.push(en ? `Account ≥ ${c.min_account_age_hours}h old` : `Tài khoản ≥ ${c.min_account_age_hours} giờ tuổi`);
  if (out.length === 0) out.push(en ? 'Open to everyone' : 'Ai cũng nhập được');
  return out;
}

function statusOf(c: RedeemCodeRow, en: boolean): { label: string; tone: string } {
  const now = Date.now();
  if (!c.active) return { label: en ? 'Disabled' : 'Đã thu hồi', tone: 'text-[#94A3B8] bg-[#94A3B8]/10' };
  if (c.expires_at && new Date(c.expires_at).getTime() <= now) return { label: en ? 'Expired' : 'Hết hạn', tone: 'text-[#F87171] bg-[#F87171]/10' };
  if (c.max_redemptions !== null && c.redeemed_count >= c.max_redemptions) return { label: en ? 'Used up' : 'Hết lượt', tone: 'text-[#FBBF24] bg-[#FBBF24]/10' };
  if (c.starts_at && new Date(c.starts_at).getTime() > now) return { label: en ? 'Scheduled' : 'Chưa mở', tone: 'text-[#60A5FA] bg-[#60A5FA]/10' };
  return { label: en ? 'Active' : 'Đang chạy', tone: 'text-[#34D399] bg-[#34D399]/10' };
}

export default function RedeemCodesPanel() {
  const en = useLocale() === 'en';
  const v = (vi: string, e: string) => (en ? e : vi);
  const loc = en ? 'en-US' : 'vi-VN';

  const [codes, setCodes] = useState<RedeemCodeRow[] | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [justCreated, setJustCreated] = useState<string[]>([]);
  const [copied, setCopied] = useState<string | null>(null);

  // Form
  const [custom, setCustom] = useState('');
  const [count, setCount] = useState('1');
  const [label, setLabel] = useState('');
  const [tokens, setTokens] = useState('20');
  const [maxUses, setMaxUses] = useState('');
  const [expireDays, setExpireDays] = useState('30');
  const [tokenDays, setTokenDays] = useState('');
  const [requirePurchase, setRequirePurchase] = useState(true);
  const [minOrders, setMinOrders] = useState('');
  const [minSpend, setMinSpend] = useState('');
  const [packIds, setPackIds] = useState<string[]>([]);
  const [requirePlan, setRequirePlan] = useState(false);
  const [ageHours, setAgeHours] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/redeem-codes', { cache: 'no-store' });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setFeedback({ type: 'error', text: body?.error?.message ?? v('Không tải được danh sách mã.', 'Could not load codes.') });
        setCodes([]);
        return;
      }
      setCodes(body.codes as RedeemCodeRow[]);
    } catch {
      setFeedback({ type: 'error', text: v('Lỗi kết nối.', 'Connection error.') });
      setCodes([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const togglePack = (id: string) =>
    setPackIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      const days = intOrUndef(expireDays);
      const payload = {
        code: custom.trim() || undefined,
        count: intOrUndef(count) ?? 1,
        label: label.trim(),
        tokens: intOrUndef(tokens) ?? 0,
        tokenValidDays: intOrUndef(tokenDays) ?? null,
        expiresAt: days ? new Date(Date.now() + days * 86_400_000).toISOString() : null,
        maxRedemptions: intOrUndef(maxUses) ?? null,
        requirePurchase,
        minPaidOrders: intOrUndef(minOrders) ?? 0,
        minPaidVnd: intOrUndef(minSpend) ?? 0,
        allowedPackIds: packIds.length > 0 ? packIds : null,
        requireActivePlan: requirePlan,
        minAccountAgeHours: intOrUndef(ageHours) ?? 0,
      };
      const res = await fetch('/api/admin/redeem-codes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setFeedback({ type: 'error', text: body?.error?.message ?? v('Không tạo được mã.', 'Could not create codes.') });
        return;
      }
      setJustCreated((body.display as string[]) ?? []);
      setCustom('');
      setFeedback({ type: 'success', text: v(`Đã tạo ${body.codes.length} mã.`, `Created ${body.codes.length} code(s).`) });
      await load();
    } catch {
      setFeedback({ type: 'error', text: v('Lỗi kết nối.', 'Connection error.') });
    } finally {
      setSubmitting(false);
    }
  }

  async function toggle(c: RedeemCodeRow) {
    setFeedback(null);
    const res = await fetch('/api/admin/redeem-codes', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: c.id, active: !c.active }),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      setFeedback({ type: 'error', text: body?.error?.message ?? v('Không cập nhật được mã.', 'Could not update the code.') });
      return;
    }
    await load();
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      setTimeout(() => setCopied((cur) => (cur === text ? null : cur)), 1500);
    } catch {
      // Trình duyệt chặn clipboard: admin tự bôi đen và sao chép
    }
  }

  const batch = (intOrUndef(count) ?? 1) > 1;

  return (
    <div className="space-y-6">
      <form onSubmit={create} className="bg-[#121B2E] border border-[#26324D] rounded-xl p-5 space-y-5">
        <div className="flex items-center gap-2">
          <Gift className="w-4 h-4 text-[#FF9F1C]" />
          <h3 className="text-sm font-bold">{v('Tạo mã quà tặng token', 'Create gift token codes')}</h3>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className={LABEL}>{v('Token tặng mỗi mã', 'Tokens per code')}</label>
            <input className={INPUT} inputMode="numeric" value={tokens} onChange={(e) => setTokens(e.target.value)} required />
          </div>
          <div>
            <label className={LABEL}>{v('Mã tự đặt (bỏ trống = tự sinh)', 'Custom code (blank = auto)')}</label>
            <input className={INPUT} value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="CAMON2026" maxLength={40} />
          </div>
          <div>
            <label className={LABEL}>{v('Số mã cần sinh', 'How many codes')}</label>
            <input className={INPUT} inputMode="numeric" value={count} onChange={(e) => setCount(e.target.value)} disabled={custom.trim() !== ''} />
          </div>
          <div>
            <label className={LABEL}>{v('Ghi chú nội bộ', 'Internal note')}</label>
            <input className={INPUT} value={label} onChange={(e) => setLabel(e.target.value)} placeholder={v('Tri ân khách cũ', 'Thank-you campaign')} maxLength={120} />
          </div>
          <div>
            <label className={LABEL}>
              {v('Tổng lượt dùng', 'Total redemptions')}
              <span className="text-[#64748B]"> {batch ? v('(mặc định 1/mã)', '(default 1 each)') : v('(trống = không giới hạn)', '(blank = unlimited)')}</span>
            </label>
            <input className={INPUT} inputMode="numeric" value={maxUses} onChange={(e) => setMaxUses(e.target.value)} />
          </div>
          <div>
            <label className={LABEL}>{v('Mã hết hạn sau (ngày)', 'Code expires in (days)')}</label>
            <input className={INPUT} inputMode="numeric" value={expireDays} onChange={(e) => setExpireDays(e.target.value)} placeholder={v('trống = không hết hạn', 'blank = never')} />
          </div>
          <div>
            <label className={LABEL}>{v('Token tặng dùng được (ngày)', 'Gifted tokens valid (days)')}</label>
            <input className={INPUT} inputMode="numeric" value={tokenDays} onChange={(e) => setTokenDays(e.target.value)} placeholder={v('trống = không hết hạn', 'blank = never')} />
          </div>
          <div>
            <label className={LABEL}>{v('Tài khoản đủ tuổi (giờ)', 'Min account age (hours)')}</label>
            <input className={INPUT} inputMode="numeric" value={ageHours} onChange={(e) => setAgeHours(e.target.value)} placeholder="0" />
          </div>
        </div>

        <fieldset className="rounded-xl border border-[#26324D] p-4 space-y-4">
          <legend className="px-2 text-[11px] font-semibold text-[#FF9F1C]">{v('Quy cách nhập', 'Eligibility rules')}</legend>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={requirePurchase} onChange={(e) => setRequirePurchase(e.target.checked)} className="accent-[#FF9F1C]" />
            {v('Phải từng mua hàng (có ít nhất 1 đơn đã thanh toán)', 'Must have purchased before (at least 1 paid order)')}
          </label>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className={LABEL}>{v('Tối thiểu số đơn đã mua', 'Min paid orders')}</label>
              <input className={INPUT} inputMode="numeric" value={minOrders} onChange={(e) => setMinOrders(e.target.value)} placeholder="0" />
            </div>
            <div>
              <label className={LABEL}>{v('Tổng tiền đã mua tối thiểu (VND)', 'Min total spend (VND)')}</label>
              <input className={INPUT} inputMode="numeric" value={minSpend} onChange={(e) => setMinSpend(e.target.value)} placeholder="0" />
            </div>
            <label className="flex items-end gap-2 text-sm cursor-pointer pb-2">
              <input type="checkbox" checked={requirePlan} onChange={(e) => setRequirePlan(e.target.checked)} className="accent-[#FF9F1C]" />
              {v('Đang có gói thành viên còn hạn', 'Has an active plan')}
            </label>
          </div>
          <div>
            <span className={LABEL}>{v('Chỉ dành cho người đã mua gói (không chọn = gói nào cũng được)', 'Only for buyers of these packs (none = any)')}</span>
            <div className="flex flex-wrap gap-2">
              {CREDIT_PACKS.map((p) => {
                const on = packIds.includes(p.id);
                return (
                  <button
                    type="button"
                    key={p.id}
                    onClick={() => togglePack(p.id)}
                    aria-pressed={on}
                    className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                      on ? 'bg-[#FF9F1C]/15 border-[#FF9F1C] text-[#FF9F1C]' : 'border-[#26324D] text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    {p.name}
                  </button>
                );
              })}
            </div>
          </div>
        </fieldset>

        <p className="text-[11px] text-[#64748B]">
          {v(
            'Giới hạn nhập chung (nhập sai, theo giờ, theo ngày, trọn đời) chỉnh trong bảng redeem_settings trên Supabase.',
            'Global entry limits (wrong attempts, per hour, per day, lifetime) are set in the redeem_settings table on Supabase.'
          )}
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 rounded-xl bg-[#FF9F1C] text-[#0B1220] text-sm font-bold disabled:opacity-60"
          >
            {submitting ? v('Đang tạo...', 'Creating...') : v('Tạo mã', 'Create')}
          </button>
          {feedback && (
            <span role="status" className={`text-sm ${feedback.type === 'success' ? 'text-[#34D399]' : 'text-[#F87171]'}`}>
              {feedback.text}
            </span>
          )}
        </div>

        {justCreated.length > 0 && (
          <div className="rounded-xl border border-[#34D399]/30 bg-[#34D399]/5 p-4">
            <div className="flex items-center justify-between gap-3 mb-2">
              <span className="text-xs font-semibold text-[#34D399]">{v('Mã vừa tạo', 'Newly created')}</span>
              <button
                type="button"
                onClick={() => void copy(justCreated.join('\n'))}
                className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8] hover:text-[#F8FAFC]"
              >
                {copied === justCreated.join('\n') ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {v('Sao chép tất cả', 'Copy all')}
              </button>
            </div>
            <pre className="text-sm font-mono text-[#F8FAFC] whitespace-pre-wrap break-all select-all">{justCreated.join('\n')}</pre>
          </div>
        )}
      </form>

      <div className="bg-[#121B2E] border border-[#26324D] rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-[#26324D]">
          <h3 className="text-sm font-bold">
            {v('Danh sách mã', 'Codes')} {codes ? `(${codes.length})` : ''}
          </h3>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8] hover:text-[#F8FAFC]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {v('Tải lại', 'Reload')}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="text-[11px] uppercase text-[#64748B]">
              <tr>
                <th className="px-5 py-3">{v('Mã', 'Code')}</th>
                <th className="px-3 py-3">Token</th>
                <th className="px-3 py-3">{v('Đã dùng', 'Used')}</th>
                <th className="px-3 py-3">{v('Quy cách', 'Rules')}</th>
                <th className="px-3 py-3">{v('Hết hạn', 'Expires')}</th>
                <th className="px-3 py-3">{v('Trạng thái', 'Status')}</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#26324D]">
              {codes === null && (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-[#64748B]">
                    {v('Đang tải...', 'Loading...')}
                  </td>
                </tr>
              )}
              {codes?.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-[#64748B]">
                    {v('Chưa có mã nào.', 'No codes yet.')}
                  </td>
                </tr>
              )}
              {codes?.map((c) => {
                const st = statusOf(c, en);
                const shown = formatRedeemCode(c.code);
                return (
                  <tr key={c.id} className="align-top">
                    <td className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => void copy(shown)}
                        className="inline-flex items-center gap-1.5 font-mono font-semibold hover:text-[#FF9F1C]"
                        title={v('Sao chép', 'Copy')}
                      >
                        {shown}
                        {copied === shown ? <Check className="w-3 h-3 text-[#34D399]" /> : <Copy className="w-3 h-3 opacity-50" />}
                      </button>
                      {c.label && <div className="text-[11px] text-[#64748B] mt-0.5">{c.label}</div>}
                    </td>
                    <td className="px-3 py-3 tabular-nums">
                      {c.tokens.toLocaleString(loc)}
                      {c.token_valid_days && <div className="text-[11px] text-[#64748B]">{c.token_valid_days} {v('ngày', 'days')}</div>}
                    </td>
                    <td className="px-3 py-3 tabular-nums">
                      {c.redeemed_count}
                      {c.max_redemptions !== null ? ` / ${c.max_redemptions}` : ' / ∞'}
                    </td>
                    <td className="px-3 py-3 text-[11px] text-[#CBD5E1] space-y-0.5">
                      {describeRules(c, en).map((r) => (
                        <div key={r}>{r}</div>
                      ))}
                    </td>
                    <td className="px-3 py-3 text-[11px] text-[#94A3B8]">
                      {c.expires_at ? new Date(c.expires_at).toLocaleDateString(loc) : v('Không', 'Never')}
                    </td>
                    <td className="px-3 py-3">
                      <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${st.tone}`}>{st.label}</span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void toggle(c)}
                        className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8] hover:text-[#F8FAFC]"
                      >
                        <Power className="w-3.5 h-3.5" />
                        {c.active ? v('Thu hồi', 'Disable') : v('Bật lại', 'Enable')}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
