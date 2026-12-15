'use client';

import React, { useState, useEffect } from 'react';
import type { Locale } from '@/lib/i18n/config';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useLocale } from '@/components/i18n/LocaleProvider';
import UnmatchedPaymentsPanel from '@/components/admin/UnmatchedPaymentsPanel';
import FilmUploadPanel from '@/components/admin/FilmUploadPanel';
import PublicVideoUploadPanel from '@/components/admin/PublicVideoUploadPanel';
import TranslatePublishPanel from '@/components/admin/TranslatePublishPanel';
import type { TranslateJobView, TranslateSummary } from '@/lib/admin/translate-queue';
import { formatVnd } from '@/config/pricing';
import type { Order, AuditLogEntry, VideoJob } from '@/lib/types';
import {
  Shield,
  Key,
  Users,
  CheckCircle2,
  AlertCircle,
  Clock,
  RefreshCw,
  Coins,
  History,
  Lock,
  Layers,
  Search,
  Filter,
  Check,
  RotateCcw,
} from 'lucide-react';
import { pick } from '@/lib/i18n/pick';

type KeyStatusValue = 'disabled' | 'exhausted' | 'resting' | 'busy' | 'ready';

interface MaskedProviderKey {
  id: string;
  provider: string;
  label: string;
  maskedKey: string;
  status: KeyStatusValue;
  reason: string | null;
  enabled: boolean;
  maxConcurrent: number;
  inFlight: number;
  okCount: number;
  quotaHits: number;
  lastUsedAt: string | null;
  cooldownUntil: string | null;
  lastError: string | null;
}

interface ProviderHealthSummary {
  provider: string;
  total: number;
  ready: number;
  busy: number;
  resting: number;
  exhausted: number;
  disabled: number;
  quotaHitsTotal: number;
  okCountTotal: number;
  keysWithError: number;
}

const KEY_STATUS_STYLE: Record<KeyStatusValue, string> = {
  ready: 'bg-[#34D399]/15 text-[#34D399]',
  busy: 'bg-[#60A5FA]/15 text-[#60A5FA]',
  resting: 'bg-[#FBBF24]/15 text-[#FBBF24]',
  exhausted: 'bg-[#F87171]/15 text-[#F87171]',
  disabled: 'bg-[#94A3B8]/15 text-[#94A3B8]',
};

const KEY_STATUS_LABEL: Record<KeyStatusValue, (locale: Locale) => string> = {
  ready: (locale) => pick(locale, { en: 'Ready', vi: 'Sẵn sàng' }),
  busy: (locale) => pick(locale, { en: 'Busy', vi: 'Đang chạy' }),
  resting: (locale) => pick(locale, { en: 'Resting (error)', vi: 'Nghỉ do lỗi' }),
  exhausted: (locale) => pick(locale, { en: 'Quota exhausted', vi: 'Hết quota' }),
  disabled: (locale) => pick(locale, { en: 'Disabled', vi: 'Đã tắt' }),
};

function fmtDateTime(iso: string | null, loc: string): string {
  return iso ? new Date(iso).toLocaleString(loc) : '—';
}

export default function AdminPage() {
  const locale = useLocale();
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));
  const loc = pick(locale, { en: 'en-US', vi: 'vi-VN' });
  const [activeTab, setActiveTab] = useState<'orders' | 'payments' | 'credits' | 'keys' | 'audit' | 'films' | 'public' | 'translate'>('orders');
  const [translateJobs, setTranslateJobs] = useState<TranslateJobView[]>([]);
  const [translateSummary, setTranslateSummary] = useState<TranslateSummary | null>(null);

  const [orders, setOrders] = useState<Order[]>([]);
  const [keys, setKeys] = useState<MaskedProviderKey[]>([]);
  const [keyHealth, setKeyHealth] = useState<ProviderHealthSummary[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [orderSearch, setOrderSearch] = useState('');

  // Manual Confirmation Modal
  const [confirmModalOrder, setConfirmModalOrder] = useState<Order | null>(null);
  const [confirmReason, setConfirmReason] = useState('');
  const [confirmSubmitting, setConfirmSubmitting] = useState(false);

  // Credit Adjustment Form
  const [targetUserId, setTargetUserId] = useState('usr_vietnam_creator_01');
  const [creditDelta, setCreditDelta] = useState<number>(50);
  const [adjustmentReason, setAdjustmentReason] = useState('');
  const [adjustSubmitting, setAdjustSubmitting] = useState(false);
  const [adjustResultToast, setAdjustResultToast] = useState<string | null>(null);

  const fetchAdminData = async () => {
    try {
      const res = await fetch('/api/admin/data');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.orders)) setOrders(data.orders);
        if (Array.isArray(data.keys)) setKeys(data.keys);
        if (Array.isArray(data.health)) setKeyHealth(data.health);
        if (Array.isArray(data.translateJobs)) setTranslateJobs(data.translateJobs);
        if (data.translateSummary) setTranslateSummary(data.translateSummary);
        if (Array.isArray(data.auditLogs)) setAuditLogs(data.auditLogs);
      }
    } catch (err) {
      console.warn('Admin fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  // Hàng chờ dịch tự cập nhật khi đang mở tab này
  useEffect(() => {
    if (activeTab !== 'translate') return;
    const timer = setInterval(() => {
      fetchAdminData();
    }, 15000);
    return () => clearInterval(timer);
  }, [activeTab]);

  const handleManualConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmModalOrder) return;
    setConfirmSubmitting(true);

    try {
      const res = await fetch('/api/admin/orders/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: confirmModalOrder.id,
          reason: confirmReason.trim(),
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setConfirmModalOrder(null);
        setConfirmReason('');
        fetchAdminData();
      } else {
        alert(data.error?.message || v('Lỗi khi xác nhận đơn', 'Error confirming the order'));
      }
    } catch {
      alert(v('Lỗi kết nối máy chủ', 'Server connection error'));
    } finally {
      setConfirmSubmitting(false);
    }
  };

  const handleCreditAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdjustSubmitting(true);
    setAdjustResultToast(null);

    try {
      const res = await fetch('/api/admin/credits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: targetUserId.trim(),
          delta: Number(creditDelta),
          reason: adjustmentReason.trim(),
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setAdjustResultToast(data.message);
        setAdjustmentReason('');
        fetchAdminData();
      } else {
        alert(data.error?.message || v('Lỗi điều chỉnh credit', 'Credit adjustment error'));
      }
    } catch {
      alert(v('Lỗi kết nối máy chủ', 'Server connection error'));
    } finally {
      setAdjustSubmitting(false);
    }
  };

  const filteredOrders = orders.filter((ord) => {
    const matchStatus = orderStatusFilter === 'all' || ord.status === orderStatusFilter;
    const matchSearch =
      !orderSearch.trim() ||
      ord.code.toLowerCase().includes(orderSearch.toLowerCase()) ||
      ord.user_id.toLowerCase().includes(orderSearch.toLowerCase());
    return matchStatus && matchSearch;
  });

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16 w-full space-y-8">
        {/* Admin Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#26324D] pb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FF9F1C]/15 text-[#FF9F1C] flex items-center justify-center">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#F8FAFC]">
                {v('Trung tâm Quản trị SONNESTRA (Admin)', 'SONNESTRA Admin Center')}
              </h1>
              <p className="text-xs text-[#94A3B8]">
                {v(
                  'Quản lý đơn hàng SePay, điều chỉnh số dư credit, kiểm tra sức khỏe khóa GPU provider và nhật ký kiểm toán.',
                  'Manage SePay orders, adjust credit balances, check GPU provider key health and review the audit log.'
                )}
              </p>
            </div>
          </div>

          <button
            onClick={fetchAdminData}
            className="flex items-center gap-1.5 text-xs bg-[#121B2E] hover:bg-[#1A2540] border border-[#26324D] text-[#F8FAFC] px-3.5 py-2 rounded-xl transition-colors self-start sm:self-auto"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#FF9F1C]" />
            <span>{v('Làm mới dữ liệu', 'Refresh data')}</span>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-[#26324D] pb-3 overflow-x-auto scrollbar-none">
          <button
            onClick={() => setActiveTab('orders')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              activeTab === 'orders'
                ? 'bg-[#FF9F1C] text-[#0B1220] shadow-md'
                : 'text-[#94A3B8] hover:text-[#F8FAFC] bg-[#121B2E]'
            }`}
          >
            {v('Quản lý Đơn hàng', 'Orders')} ({orders.length})
          </button>

          <button
            onClick={() => setActiveTab('payments')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              activeTab === 'payments'
                ? 'bg-[#FF9F1C] text-[#0B1220] shadow-md'
                : 'text-[#94A3B8] hover:text-[#F8FAFC] bg-[#121B2E]'
            }`}
          >
            {v('Thanh toán chưa khớp', 'Unmatched payments')}
          </button>

          <button
            onClick={() => setActiveTab('credits')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              activeTab === 'credits'
                ? 'bg-[#FF9F1C] text-[#0B1220] shadow-md'
                : 'text-[#94A3B8] hover:text-[#F8FAFC] bg-[#121B2E]'
            }`}
          >
            {v('Điều chỉnh Credit & Audit Log', 'Credit adjustments & audit log')}
          </button>

          <button
            onClick={() => setActiveTab('keys')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              activeTab === 'keys'
                ? 'bg-[#FF9F1C] text-[#0B1220] shadow-md'
                : 'text-[#94A3B8] hover:text-[#F8FAFC] bg-[#121B2E]'
            }`}
          >
            {v('Cụm Khóa Provider GPU', 'GPU provider keys')} ({keys.length})
          </button>

          <button
            onClick={() => setActiveTab('films')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              activeTab === 'films'
                ? 'bg-[#FF9F1C] text-[#0B1220] shadow-md'
                : 'text-[#94A3B8] hover:text-[#F8FAFC] bg-[#121B2E]'
            }`}
          >
            {v('Tải file phim', 'Film uploads')}
          </button>

          <button
            onClick={() => setActiveTab('public')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              activeTab === 'public'
                ? 'bg-[#FF9F1C] text-[#0B1220] shadow-md'
                : 'text-[#94A3B8] hover:text-[#F8FAFC] bg-[#121B2E]'
            }`}
          >
            {v('Đăng video công khai', 'Publish public video')}
          </button>

          <button
            onClick={() => setActiveTab('translate')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              activeTab === 'translate'
                ? 'bg-[#FF9F1C] text-[#0B1220] shadow-md'
                : 'text-[#94A3B8] hover:text-[#F8FAFC] bg-[#121B2E]'
            }`}
          >
            {v('Dịch & tự đăng', 'Translate & auto-publish')}
          </button>
        </div>

        {/* TAB: GIAO DỊCH CHƯA KHỚP */}
        {activeTab === 'payments' && <UnmatchedPaymentsPanel />}

        {/* TAB: TẢI FILE PHIM LÊN VPS */}
        {activeTab === 'films' && <FilmUploadPanel />}

        {/* TAB: VIDEO CÔNG KHAI (không gắn job) */}
        {activeTab === 'public' && <PublicVideoUploadPanel />}

        {/* TAB: DỊCH VIDEO RỒI TỰ ĐĂNG CÔNG KHAI */}
        {activeTab === 'translate' && (
          <TranslatePublishPanel jobs={translateJobs} summary={translateSummary} onRefresh={fetchAdminData} />
        )}

        {/* TAB 1: ORDERS MANAGEMENT */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            {/* Filter toolbar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-[#121B2E] border border-[#26324D] p-4 rounded-xl">
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Filter className="w-4 h-4 text-[#94A3B8]" />
                <span className="text-xs text-[#94A3B8]">{v('Trạng thái:', 'Status:')}</span>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="bg-[#0B1220] border border-[#26324D] text-xs text-[#F8FAFC] rounded-lg px-2.5 py-1.5 outline-none"
                >
                  <option value="all">{v('Tất cả', 'All')} ({orders.length})</option>
                  <option value="pending">{v('Chờ thanh toán', 'Awaiting payment')}</option>
                  <option value="paid">{v('Đã thanh toán', 'Paid')}</option>
                  <option value="expired">{v('Hết hạn', 'Expired')}</option>
                </select>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder={v('Tìm mã đơn (SN...) hoặc User...', 'Search order code (SN...) or user...')}
                  className="w-full bg-[#0B1220] border border-[#26324D] rounded-lg pl-8 pr-3 py-1.5 text-xs text-[#F8FAFC] placeholder-[#64748B] outline-none"
                />
              </div>
            </div>

            {/* Orders Table */}
            <div className="bg-[#121B2E] border border-[#26324D] rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-[#26324D] text-[11px] uppercase tracking-wider text-[#94A3B8] bg-[#0B1220]/60">
                      <th className="py-3 px-4 font-semibold">{v('Mã đơn (Code)', 'Order code')}</th>
                      <th className="py-3 px-4 font-semibold">{v('Khách hàng (User ID)', 'Customer (User ID)')}</th>
                      <th className="py-3 px-4 font-semibold">{v('Số tiền', 'Amount')}</th>
                      <th className="py-3 px-4 font-semibold">Credit</th>
                      <th className="py-3 px-4 font-semibold">{v('Trạng thái', 'Status')}</th>
                      <th className="py-3 px-4 font-semibold">{v('Ngày tạo', 'Created')}</th>
                      <th className="py-3 px-4 font-semibold text-right">{v('Thao tác Admin', 'Admin action')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1A2540]">
                    {filteredOrders.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-xs text-[#94A3B8]">
                          {v('Không có đơn hàng nào thỏa mãn bộ lọc.', 'No orders match the filter.')}
                        </td>
                      </tr>
                    ) : (
                      filteredOrders.map((ord) => (
                        <tr key={ord.id} className="hover:bg-[#1A2540]/40 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-[#FF9F1C]">
                            {ord.code}
                          </td>
                          <td className="py-3 px-4 text-xs font-mono text-[#F8FAFC]">
                            {ord.user_id}
                          </td>
                          <td className="py-3 px-4 font-semibold text-[#F8FAFC]">
                            {formatVnd(ord.amount_vnd)}
                          </td>
                          <td className="py-3 px-4 font-bold text-[#34D399]">
                            +{ord.credits} cr
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold ${
                                ord.status === 'paid'
                                  ? 'bg-[#34D399]/15 text-[#34D399]'
                                  : ord.status === 'pending'
                                  ? 'bg-[#FF9F1C]/15 text-[#FF9F1C]'
                                  : 'bg-[#94A3B8]/15 text-[#94A3B8]'
                              }`}
                            >
                              {ord.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-xs text-[#94A3B8]">
                            {new Date(ord.created_at).toLocaleDateString(loc)}
                          </td>
                          <td className="py-3 px-4 text-right">
                            {ord.status === 'pending' && (
                              <button
                                onClick={() => setConfirmModalOrder(ord)}
                                className="bg-[#FF9F1C] hover:bg-[#FFB347] text-[#0B1220] px-3 py-1 rounded-lg text-xs font-bold transition-colors"
                              >
                                {v('Xác nhận thủ công', 'Confirm manually')}
                              </button>
                            )}
                            {ord.status === 'paid' && (
                              <span className="text-xs text-[#34D399] font-medium flex items-center justify-end gap-1">
                                <Check className="w-3.5 h-3.5" />
                                <span>{v('Đã khớp', 'Matched')}</span>
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: CREDIT ADJUSTMENT & AUDIT LOG */}
        {activeTab === 'credits' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Adjustment Form */}
            <div className="lg:col-span-5 bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 space-y-5 shadow-xl">
              <div>
                <h2 className="text-base font-bold text-[#F8FAFC] flex items-center gap-2">
                  <Coins className="w-5 h-5 text-[#FF9F1C]" />
                  <span>{v('Điều chỉnh Credit Khách hàng', 'Adjust customer credits')}</span>
                </h2>
                <p className="text-xs text-[#94A3B8] mt-1">
                  {v(
                    'Cộng hoặc trừ credit trực tiếp vào tài khoản. Mọi thay đổi đều bắt buộc ghi rõ lý do vào sổ kiểm toán.',
                    'Add or deduct credits directly from an account. Every change requires a reason recorded in the audit log.'
                  )}
                </p>
              </div>

              {adjustResultToast && (
                <div className="bg-[#34D399]/10 border border-[#34D399]/30 rounded-xl p-3 text-xs text-[#34D399] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{adjustResultToast}</span>
                </div>
              )}

              <form onSubmit={handleCreditAdjustment} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#F8FAFC]">User ID</label>
                  <input
                    type="text"
                    required
                    value={targetUserId}
                    onChange={(e) => setTargetUserId(e.target.value)}
                    placeholder="usr_vietnam_creator_01"
                    className="w-full bg-[#0B1220] border border-[#26324D] rounded-xl px-3.5 py-2 text-xs font-mono text-[#F8FAFC] outline-none focus:border-[#FF9F1C]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#F8FAFC]">
                    {v('Số lượng Credit (dương để cộng, âm để trừ)', 'Credit amount (positive to add, negative to deduct)')}
                  </label>
                  <input
                    type="number"
                    required
                    value={creditDelta}
                    onChange={(e) => setCreditDelta(parseInt(e.target.value) || 0)}
                    placeholder={v('Ví dụ: 50 hoặc -20', 'For example: 50 or -20')}
                    className="w-full bg-[#0B1220] border border-[#26324D] rounded-xl px-3.5 py-2 text-xs font-mono text-[#F8FAFC] outline-none focus:border-[#FF9F1C]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#F8FAFC]">
                    {v('Lý do điều chỉnh (Bắt buộc tối thiểu 5 ký tự)', 'Reason for adjustment (at least 5 characters required)')}
                  </label>
                  <textarea
                    rows={2}
                    required
                    minLength={5}
                    value={adjustmentReason}
                    onChange={(e) => setAdjustmentReason(e.target.value)}
                    placeholder={v('Ví dụ: Bù lỗi timeout GPU tác vụ #job_101 hoặc tặng thưởng đối tác...', 'For example: refund for GPU timeout on job #job_101, or a partner bonus...')}
                    className="w-full bg-[#0B1220] border border-[#26324D] rounded-xl p-3 text-xs text-[#F8FAFC] outline-none focus:border-[#FF9F1C]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={adjustSubmitting}
                  className="w-full bg-[#FF9F1C] hover:bg-[#FFB347] disabled:opacity-50 text-[#0B1220] py-2.5 rounded-xl font-bold text-xs transition-colors"
                >
                  {adjustSubmitting ? v('Đang lưu sổ kiểm toán...', 'Saving to audit log...') : v('Ghi nhận điều chỉnh', 'Record adjustment')}
                </button>
              </form>
            </div>

            {/* Right: Audit Logs Table */}
            <div className="lg:col-span-7 bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#F8FAFC] flex items-center gap-2">
                  <History className="w-5 h-5 text-[#34D399]" />
                  <span>{v('Sổ kiểm toán hành động (Audit Log)', 'Audit log')}</span>
                </h2>
                <span className="text-[11px] text-[#94A3B8]">{v('Ghi bất biến', 'Immutable record')}</span>
              </div>

              <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                {auditLogs.length === 0 ? (
                  <div className="text-center py-8 text-xs text-[#94A3B8]">
                    {v('Chưa có nhật ký ghi nhận.', 'No log entries yet.')}
                  </div>
                ) : (
                  auditLogs.map((log) => (
                    <div
                      key={log.id}
                      className="bg-[#0B1220] p-3 rounded-xl border border-[#26324D] text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#FF9F1C]">{log.action}</span>
                        <span className="text-[10px] text-[#94A3B8]">
                          {new Date(log.created_at).toLocaleString(loc)}
                        </span>
                      </div>
                      <div className="text-[#F8FAFC] font-mono text-[11px]">
                        {v('Thực hiện bởi:', 'Actor:')} <span className="text-[#34D399]">{log.actor}</span> | {v('Mục tiêu:', 'Target:')}{' '}
                        {log.target}
                      </div>
                      <pre className="text-[10px] text-[#94A3B8] bg-[#121B2E] p-1.5 rounded overflow-x-auto">
                        {JSON.stringify(log.detail)}
                      </pre>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: KEY POOL HEALTH PANEL */}
        {activeTab === 'keys' && (
          <div className="space-y-6">
            <div className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 shadow-xl">
              <h2 className="text-base font-bold text-[#F8FAFC] mb-2 flex items-center gap-2">
                <Key className="w-5 h-5 text-[#FF9F1C]" />
                <span>{v('Bảng theo dõi sức khỏe Cụm Khóa GPU Video Provider', 'GPU video provider key health')}</span>
              </h2>
              <p className="text-xs text-[#94A3B8] max-w-2xl">
                {v(
                  'Tất cả khóa API của nhà cung cấp GPU (Luma, Runway, Kling...) được quản lý tập trung và chỉ hiển thị giá trị đã che (Masked) để bảo mật tuyệt đối.',
                  'All GPU provider API keys (Luma, Runway, Kling...) are managed centrally and only shown masked for maximum security.'
                )}
              </p>
            </div>

            {/* Tổng hợp theo nhà cung cấp */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {keyHealth.length === 0 && (
                <div className="md:col-span-3 text-xs text-[#94A3B8] bg-[#121B2E] border border-[#26324D] rounded-2xl p-6">
                  {v('Chưa có khóa nào trong cụm.', 'No keys in the pool yet.')}
                </div>
              )}
              {keyHealth.map((h) => (
                <div key={h.provider} className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 space-y-4 shadow-xl">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#F8FAFC]">{h.provider}</span>
                    <span className="text-[10px] text-[#94A3B8]">
                      {v('Tổng', 'Total')}: {h.total} {v('khóa', 'keys')}
                    </span>
                  </div>

                  <div className={`rounded-xl border p-3 ${h.exhausted > 0 ? 'bg-[#F87171]/10 border-[#F87171]/30' : 'bg-[#0B1220] border-[#26324D]'}`}>
                    <span className="text-[10px] text-[#94A3B8] block">{v('Khóa đã hết quota (đang nghỉ)', 'Keys out of quota (resting now)')}</span>
                    <span className={`text-2xl font-bold ${h.exhausted > 0 ? 'text-[#F87171]' : 'text-[#F8FAFC]'}`}>{h.exhausted}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-[#0B1220] p-2.5 rounded-lg border border-[#26324D]">
                      <span className="text-[10px] text-[#94A3B8] block">{v('Sẵn sàng', 'Ready')}</span>
                      <span className="font-bold text-[#34D399]">{h.ready}</span>
                    </div>
                    <div className="bg-[#0B1220] p-2.5 rounded-lg border border-[#26324D]">
                      <span className="text-[10px] text-[#94A3B8] block">{v('Đang chạy', 'Busy')}</span>
                      <span className="font-bold text-[#60A5FA]">{h.busy}</span>
                    </div>
                    <div className="bg-[#0B1220] p-2.5 rounded-lg border border-[#26324D]">
                      <span className="text-[10px] text-[#94A3B8] block">{v('Nghỉ do lỗi', 'Resting (error)')}</span>
                      <span className="font-bold text-[#FBBF24]">{h.resting}</span>
                    </div>
                    <div className="bg-[#0B1220] p-2.5 rounded-lg border border-[#26324D]">
                      <span className="text-[10px] text-[#94A3B8] block">{v('Đã tắt', 'Disabled')}</span>
                      <span className="font-bold text-[#94A3B8]">{h.disabled}</span>
                    </div>
                    <div className="bg-[#0B1220] p-2.5 rounded-lg border border-[#26324D]">
                      <span className="text-[10px] text-[#94A3B8] block">{v('Tổng lần hết quota', 'Total quota hits')}</span>
                      <span className="font-bold text-[#F8FAFC]">{h.quotaHitsTotal}</span>
                    </div>
                    <div className="bg-[#0B1220] p-2.5 rounded-lg border border-[#26324D]">
                      <span className="text-[10px] text-[#94A3B8] block">{v('Tổng lần thành công', 'Total successes')}</span>
                      <span className="font-bold text-[#F8FAFC]">{h.okCountTotal}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Bảng chi tiết từng khóa (chỉ hiển thị giá trị đã che) */}
            <div className="bg-[#121B2E] border border-[#26324D] rounded-2xl shadow-xl overflow-hidden">
              <div className="p-4 border-b border-[#26324D] text-xs font-bold text-[#F8FAFC]">
                {v('Chi tiết từng khóa', 'Key details')}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#0B1220] text-[#94A3B8] text-[10px] uppercase">
                    <tr>
                      <th className="px-3 py-2">{v('Nhà cung cấp', 'Provider')}</th>
                      <th className="px-3 py-2">{v('Nhãn', 'Label')}</th>
                      <th className="px-3 py-2">{v('Khóa (đã che)', 'Key (masked)')}</th>
                      <th className="px-3 py-2">{v('Trạng thái', 'Status')}</th>
                      <th className="px-3 py-2 text-right">{v('Thành công', 'OK')}</th>
                      <th className="px-3 py-2 text-right">{v('Hết quota', 'Quota hits')}</th>
                      <th className="px-3 py-2 text-right">{v('Đang chạy / Tối đa', 'In-flight / Max')}</th>
                      <th className="px-3 py-2">{v('Dùng lần cuối', 'Last used')}</th>
                      <th className="px-3 py-2">{v('Nghỉ đến', 'Rest until')}</th>
                      <th className="px-3 py-2">{v('Lý do', 'Reason')}</th>
                      <th className="px-3 py-2">{v('Lỗi gần nhất', 'Last error')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1A2540] text-[#F8FAFC]">
                    {keys.length === 0 && (
                      <tr>
                        <td colSpan={11} className="px-3 py-6 text-center text-[#94A3B8]">
                          {v('Không có dữ liệu.', 'No data.')}
                        </td>
                      </tr>
                    )}
                    {keys.map((k) => (
                      <tr key={k.id} className="align-top">
                        <td className="px-3 py-2 font-semibold">{k.provider}</td>
                        <td className="px-3 py-2 text-[#94A3B8]">{k.label}</td>
                        <td className="px-3 py-2 font-mono text-[#FF9F1C]">{k.maskedKey}</td>
                        <td className="px-3 py-2">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${KEY_STATUS_STYLE[k.status]}`}>
                            {KEY_STATUS_LABEL[k.status](locale)}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right">{k.okCount}</td>
                        <td className={`px-3 py-2 text-right ${k.quotaHits > 0 ? 'text-[#F87171] font-bold' : ''}`}>{k.quotaHits}</td>
                        <td className="px-3 py-2 text-right">{k.inFlight} / {k.maxConcurrent}</td>
                        <td className="px-3 py-2 text-[#94A3B8] whitespace-nowrap">{fmtDateTime(k.lastUsedAt, loc)}</td>
                        <td className="px-3 py-2 text-[#94A3B8] whitespace-nowrap">{fmtDateTime(k.cooldownUntil, loc)}</td>
                        <td className="px-3 py-2 text-[#94A3B8]">{k.reason ?? '—'}</td>
                        <td className="px-3 py-2 text-[#F87171] max-w-xs break-words">{k.lastError ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Modal Xác nhận đơn thủ công */}
        {confirmModalOrder && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#121B2E] border border-[#26324D] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
              <h3 className="text-base font-bold text-[#F8FAFC]">
                {v('Xác nhận thanh toán thủ công cho đơn', 'Confirm manual payment for order')} {confirmModalOrder.code}
              </h3>
              <p className="text-xs text-[#94A3B8]">
                {v('Số tiền:', 'Amount:')} <strong className="text-[#F8FAFC]">{formatVnd(confirmModalOrder.amount_vnd)}</strong> | {v('Khách nhận:', 'Customer receives:')}{' '}
                <strong className="text-[#FF9F1C]">+{confirmModalOrder.credits} credits</strong>.
              </p>

              <form onSubmit={handleManualConfirm} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#F8FAFC]">
                    {v('Lý do xác nhận thủ công (Bắt buộc tối thiểu 5 ký tự)', 'Reason for manual confirmation (at least 5 characters required)')}
                  </label>
                  <textarea
                    rows={3}
                    required
                    minLength={5}
                    value={confirmReason}
                    onChange={(e) => setConfirmReason(e.target.value)}
                    placeholder={v('Ví dụ: Khách gửi ủy nhiệm chi qua Zalo hoặc SePay chưa kịp gửi webhook...', 'For example: the customer sent a payment order via Zalo, or SePay has not sent the webhook yet...')}
                    className="w-full bg-[#0B1220] border border-[#26324D] rounded-xl p-3 text-xs text-[#F8FAFC] outline-none focus:border-[#FF9F1C]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setConfirmModalOrder(null)}
                    className="px-4 py-2 rounded-xl text-xs text-[#94A3B8] hover:bg-[#1A2540]"
                  >
                    {v('Đóng', 'Close')}
                  </button>
                  <button
                    type="submit"
                    disabled={confirmSubmitting}
                    className="bg-[#FF9F1C] hover:bg-[#FFB347] text-[#0B1220] px-5 py-2 rounded-xl font-bold text-xs"
                  >
                    {confirmSubmitting ? v('Đang xác nhận...', 'Confirming...') : v('Xác nhận & Cộng Credit', 'Confirm & add credits')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
