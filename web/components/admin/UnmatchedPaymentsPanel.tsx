'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { formatVnd, CREDIT_PACKS } from '@/config/pricing';
import { RefreshCw, AlertCircle, CheckCircle2, Search } from 'lucide-react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { pick } from '@/lib/i18n/pick';

interface UnmatchedPayment {
  id: string;
  sepay_transaction_id: string;
  amount_vnd: number;
  received_at: string;
  content: string;
  account_number: string | null;
}

interface OpenOrder {
  id: string;
  code: string;
  user_id: string;
  user_email: string;
  pack_id: string;
  amount_vnd: number;
  credits: number;
  status: string;
  created_at: string;
}

interface Feedback {
  type: 'success' | 'error';
  text: string;
}

const packName = (id: string) => CREDIT_PACKS.find((p) => p.id === id)?.name ?? id;

const minutesBetween = (a: string, b: string) => Math.abs(new Date(a).getTime() - new Date(b).getTime()) / 60000;

/** Gợi ý đơn cho một giao dịch: cùng số tiền trước, rồi đến thời gian tạo đơn gần giao dịch nhất. */
function rankOrders(payment: UnmatchedPayment, orders: OpenOrder[]) {
  return [...orders].sort((x, y) => {
    const xExact = x.amount_vnd === payment.amount_vnd ? 0 : 1;
    const yExact = y.amount_vnd === payment.amount_vnd ? 0 : 1;
    if (xExact !== yExact) return xExact - yExact;
    return minutesBetween(x.created_at, payment.received_at) - minutesBetween(y.created_at, payment.received_at);
  });
}

export default function UnmatchedPaymentsPanel() {
  const locale = useLocale();
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));
  const loc = pick(locale, { en: 'en-US', vi: 'vi-VN' });
  const [payments, setPayments] = useState<UnmatchedPayment[]>([]);
  const [orders, setOrders] = useState<OpenOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Record<string, string>>({});
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/payments');
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setFeedback({ type: 'error', text: body?.error?.message ?? v('Không tải được danh sách.', 'Could not load the list.') });
        return;
      }
      setPayments(body.payments ?? []);
      setOrders(body.openOrders ?? []);
    } catch {
      setFeedback({ type: 'error', text: v('Lỗi kết nối máy chủ.', 'Server connection error.') });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Chỉ tự chọn khi đúng một đơn có cùng số tiền. Nhiều đơn trùng số tiền thì admin phải tự chọn.
  const defaultSelection = useMemo(() => {
    const out: Record<string, string> = {};
    for (const p of payments) {
      const exact = orders.filter((o) => o.amount_vnd === p.amount_vnd);
      if (exact.length === 1) out[p.id] = exact[0].id;
    }
    return out;
  }, [payments, orders]);

  const filtered = payments.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return p.content.toLowerCase().includes(q) || p.sepay_transaction_id.includes(q) || String(p.amount_vnd).includes(q);
  });

  const match = async (payment: UnmatchedPayment) => {
    const orderId = selectedOrder[payment.id] ?? defaultSelection[payment.id];
    const reason = (reasons[payment.id] ?? '').trim();
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;

    const ok = window.confirm(
      v(
        `Ghép giao dịch ${formatVnd(payment.amount_vnd)} với đơn ${order.code}?\n` +
          `Khách: ${order.user_email}\nGói: ${packName(order.pack_id)} (+${order.credits} credit)\n\n` +
          `Thao tác này sẽ cộng credit và không hoàn tác tự động.`,
        `Match payment ${formatVnd(payment.amount_vnd)} to order ${order.code}?\n` +
          `Customer: ${order.user_email}\nPack: ${packName(order.pack_id)} (+${order.credits} credits)\n\n` +
          `This will add credits and cannot be undone automatically.`
      )
    );
    if (!ok) return;

    setBusyId(payment.id);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/payments/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentId: payment.id, orderId: order.id, reason }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setFeedback({ type: 'error', text: body?.error?.message ?? v('Không ghép được giao dịch.', 'Could not match the payment.') });
        return;
      }
      setFeedback({ type: 'success', text: body.message });
      setReasons((r) => ({ ...r, [payment.id]: '' }));
      await load();
    } catch {
      setFeedback({ type: 'error', text: v('Lỗi kết nối máy chủ.', 'Server connection error.') });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">{v('Giao dịch chưa khớp', 'Unmatched payments')}</h2>
          <p className="text-xs text-[#94A3B8] mt-1">
            {v(
              'Các khoản tiền về từ SePay nhưng nội dung không có mã đơn. Chọn đúng đơn của khách rồi ghép để cộng credit.',
              'Transfers received through SePay whose content has no order code. Select the customer\'s order, then match it to add credits.'
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={v('Tìm nội dung, số tiền, mã giao dịch', 'Search content, amount, transaction ID')}
              className="bg-[#0B1220] border border-[#26324D] rounded-xl pl-9 pr-3 py-2 text-xs text-[#F8FAFC] placeholder-[#64748B] w-64 outline-none focus:border-[#FF9F1C]"
            />
          </div>
          <button onClick={load} className="flex items-center gap-1.5 text-xs bg-[#121B2E] hover:bg-[#1A2540] border border-[#26324D] px-3 py-2 rounded-xl">
            <RefreshCw className={`w-3.5 h-3.5 text-[#FF9F1C] ${loading ? 'animate-spin' : ''}`} />
            <span>{v('Làm mới', 'Refresh')}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-xl px-4 py-3 text-xs flex items-start gap-2 border ${
            feedback.type === 'success'
              ? 'bg-[#34D399]/10 border-[#34D399]/30 text-[#34D399]'
              : 'bg-[#F87171]/10 border-[#F87171]/30 text-[#F87171]'
          }`}
        >
          {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <div className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-8 text-center text-sm text-[#94A3B8]">
          {v('Không có giao dịch chưa khớp nào.', 'No unmatched payments.')}
        </div>
      )}

      <div className="space-y-3">
        {filtered.map((p) => {
          const ranked = rankOrders(p, orders);
          const selected = selectedOrder[p.id] ?? defaultSelection[p.id] ?? '';
          const chosen = orders.find((o) => o.id === selected);
          const reason = reasons[p.id] ?? '';
          const canSubmit = !!chosen && reason.trim().length >= 5 && busyId !== p.id;

          return (
            <div key={p.id} className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-5 space-y-4">
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-lg font-bold text-[#34D399] tabular-nums">+{formatVnd(p.amount_vnd)}</div>
                  <div className="text-xs text-[#94A3B8] mt-1">{new Date(p.received_at).toLocaleString(loc)}</div>
                </div>
                <div className="text-xs text-[#94A3B8] md:text-right min-w-0">
                  <div>{v('Mã giao dịch SePay:', 'SePay transaction ID:')} <span className="font-mono text-[#CBD5E1]">{p.sepay_transaction_id}</span></div>
                  {p.account_number && <div className="mt-1">{v('Tài khoản nhận:', 'Receiving account:')} <span className="font-mono text-[#CBD5E1]">{p.account_number}</span></div>}
                </div>
              </div>

              <div className="bg-[#0B1220] border border-[#26324D] rounded-xl p-3">
                <div className="text-[10px] uppercase tracking-wider text-[#64748B] font-semibold">{v('Nội dung chuyển khoản', 'Transfer content')}</div>
                <div className="text-sm font-mono text-[#F8FAFC] break-all mt-1">{p.content || v('(trống)', '(empty)')}</div>
              </div>

              <div className="grid md:grid-cols-[1fr_auto] gap-3 items-end">
                <div className="space-y-1.5 min-w-0">
                  <label htmlFor={`order-${p.id}`} className="block text-[11px] font-semibold text-[#CBD5E1] uppercase tracking-wider">
                    {v('Chọn đơn của khách', 'Select the customer order')}
                  </label>
                  <select
                    id={`order-${p.id}`}
                    value={selected}
                    onChange={(e) => setSelectedOrder((s) => ({ ...s, [p.id]: e.target.value }))}
                    className="w-full bg-[#0B1220] border border-[#26324D] rounded-xl px-3 py-2.5 text-xs text-[#F8FAFC] outline-none focus:border-[#FF9F1C]"
                  >
                    <option value="">
                      {ranked.length ? v('— Chọn đơn —', '— Select order —') : v('Không có đơn đang chờ trong 24 giờ', 'No pending orders in the last 24 hours')}
                    </option>
                    {ranked.map((o) => {
                      const exact = o.amount_vnd === p.amount_vnd;
                      return (
                        <option key={o.id} value={o.id}>
                          {`${exact ? '' : v('[khác số tiền] ', '[different amount] ')}${o.code} · ${o.user_email} · ${packName(o.pack_id)} · ${formatVnd(o.amount_vnd)} · ${v('tạo', 'created')} ${new Date(o.created_at).toLocaleTimeString(loc)}`}
                        </option>
                      );
                    })}
                  </select>
                  {chosen && chosen.amount_vnd !== p.amount_vnd && (
                    <p className="text-[11px] text-[#FBBF24]">
                      {v(
                        `Đơn này có giá ${formatVnd(chosen.amount_vnd)}, khác số tiền đã nhận ${formatVnd(p.amount_vnd)}. Chỉ ghép khi đã kiểm tra với khách.`,
                        `This order costs ${formatVnd(chosen.amount_vnd)}, which differs from the ${formatVnd(p.amount_vnd)} received. Only match after checking with the customer.`
                      )}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => match(p)}
                  disabled={!canSubmit}
                  className="btn-primary btn-sm whitespace-nowrap"
                >
                  {busyId === p.id ? v('Đang ghép...', 'Matching...') : v('Ghép và cộng credit', 'Match and add credits')}
                </button>
              </div>

              <div className="space-y-1.5">
                <label htmlFor={`reason-${p.id}`} className="block text-[11px] font-semibold text-[#CBD5E1] uppercase tracking-wider">
                  {v('Lý do ghép (bắt buộc)', 'Reason for matching (required)')}
                </label>
                <input
                  id={`reason-${p.id}`}
                  value={reason}
                  onChange={(e) => setReasons((r) => ({ ...r, [p.id]: e.target.value }))}
                  placeholder={v('Ví dụ: khách gửi ảnh chụp giao dịch, khớp số tiền và thời gian', 'For example: the customer sent a screenshot; amount and time match')}
                  maxLength={300}
                  className="w-full bg-[#0B1220] border border-[#26324D] rounded-xl px-3 py-2.5 text-xs text-[#F8FAFC] placeholder-[#64748B] outline-none focus:border-[#FF9F1C]"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
