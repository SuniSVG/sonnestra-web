'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AuthGate from '@/components/AuthGate';
import { Avatar } from '@/components/AuthMenu';
import { useSession, displayNameOf } from '@/hooks/use-session';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { Coins, CheckCircle2, Loader2, Film, Settings, LayoutDashboard, Sparkles, ShieldCheck, Mail, CalendarDays, AlertCircle } from 'lucide-react';

interface ProfileData {
  profile: { id: string; email: string; role: 'customer' | 'admin'; display_name: string | null; created_at: string };
  stats: { total: number; done: number; active: number; failed: number };
  balance: number;
}

export default function ProfilePage() {
  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />
      <main className="flex-1 bg-dots">
        <AuthGate
          next="/profile"
          title="Đăng nhập để xem hồ sơ"
          description="Hồ sơ, số dư credit và thống kê tác vụ chỉ hiển thị cho chủ tài khoản."
        >
          <ProfileContent />
        </AuthGate>
      </main>
      <Footer />
    </div>
  );
}

function ProfileContent() {
  const { user } = useSession();
  const [data, setData] = useState<ProfileData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/profile')
      .then(async (res) => {
        const body = await res.json().catch(() => null);
        if (cancelled) return;
        if (!res.ok) {
          setLoadError(body?.error?.message ?? 'Không tải được hồ sơ.');
          return;
        }
        setData(body as ProfileData);
        setDraftName((body as ProfileData).profile.display_name ?? '');
      })
      .catch(() => {
        if (!cancelled) setLoadError('Lỗi kết nối. Vui lòng thử lại.');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const shownName = data?.profile.display_name || displayNameOf(user);

  const saveName = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = draftName.trim();
    if (name.length < 2) {
      setNotice({ type: 'error', text: 'Tên hiển thị cần ít nhất 2 ký tự.' });
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ display_name: name }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setNotice({ type: 'error', text: body?.error?.message ?? 'Không lưu được thay đổi.' });
        return;
      }
      // Đồng bộ tên trong phiên đăng nhập để avatar trên thanh điều hướng đổi theo ngay
      await createSupabaseBrowserClient()
        .auth.updateUser({ data: { full_name: name } })
        .catch(() => undefined);
      setData((prev) => (prev ? { ...prev, profile: { ...prev.profile, display_name: name } } : prev));
      setNotice({ type: 'success', text: 'Đã lưu tên hiển thị.' });
    } catch {
      setNotice({ type: 'error', text: 'Lỗi kết nối. Vui lòng thử lại.' });
    } finally {
      setSaving(false);
    }
  };

  if (loadError) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20">
        <div className="glass rounded-2xl p-6 flex items-start gap-3 text-sm text-[#F87171]">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{loadError}</span>
        </div>
      </div>
    );
  }

  const created = data ? new Date(data.profile.created_at).toLocaleDateString('vi-VN') : '';
  const stats = [
    { label: 'Số dư credit', value: data?.balance ?? '—', icon: Coins, tone: 'text-[#FF9F1C]' },
    { label: 'Video hoàn thành', value: data?.stats.done ?? '—', icon: CheckCircle2, tone: 'text-[#34D399]' },
    { label: 'Đang xử lý', value: data?.stats.active ?? '—', icon: Loader2, tone: 'text-[#FBBF24]' },
    { label: 'Tổng tác vụ', value: data?.stats.total ?? '—', icon: Film, tone: 'text-[#94A3B8]' },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 animate-fade-up">
      {/* Thẻ hồ sơ */}
      <section className="glass rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center gap-6">
        {data ? <Avatar name={shownName} size="xl" /> : <div className="w-24 h-24 rounded-full bg-[#1A2540] animate-pulse" />}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold truncate">{shownName || 'Đang tải...'}</h1>
            {data?.profile.role === 'admin' ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider bg-[#FF9F1C]/15 text-[#FF9F1C] px-2.5 py-1 rounded-full">
                <ShieldCheck className="w-3.5 h-3.5" /> Quản trị viên
              </span>
            ) : (
              <span className="text-[11px] font-semibold uppercase tracking-wider bg-[#34D399]/10 text-[#34D399] px-2.5 py-1 rounded-full">
                Thành viên
              </span>
            )}
          </div>
          <div className="mt-3 flex flex-col sm:flex-row sm:flex-wrap gap-x-6 gap-y-2 text-sm text-[#94A3B8]">
            <span className="inline-flex items-center gap-2 min-w-0">
              <Mail className="w-4 h-4 shrink-0" /> <span className="truncate">{data?.profile.email ?? user?.email}</span>
            </span>
            {created && (
              <span className="inline-flex items-center gap-2">
                <CalendarDays className="w-4 h-4 shrink-0" /> Tham gia {created}
              </span>
            )}
          </div>
        </div>
        <Link href="/settings" className="btn-secondary btn-sm self-start sm:self-center">
          <Settings className="w-4 h-4" /> Cài đặt
        </Link>
      </section>

      {/* Thống kê */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="glass rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#94A3B8] font-medium">{label}</span>
              <Icon className={`w-4 h-4 ${tone} ${label === 'Đang xử lý' && data?.stats.active ? 'animate-spin' : ''}`} />
            </div>
            <div className="mt-3 text-2xl sm:text-3xl font-bold tabular-nums">{value}</div>
          </div>
        ))}
      </section>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Chỉnh sửa tên hiển thị */}
        <section className="glass rounded-3xl p-6 lg:col-span-2">
          <h2 className="text-lg font-bold">Thông tin cá nhân</h2>
          <p className="text-xs text-[#94A3B8] mt-1">Tên hiển thị xuất hiện trên thanh điều hướng và trong các thông báo.</p>

          <form onSubmit={saveName} className="mt-6 space-y-5">
            <div className="space-y-1.5">
              <label htmlFor="display-name" className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider">
                Tên hiển thị
              </label>
              <input
                id="display-name"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                maxLength={60}
                disabled={!data}
                placeholder="Nhập tên của bạn"
                className="w-full bg-[#0B1220] border border-[#26324D] rounded-xl px-4 py-3 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-[#FF9F1C] focus:ring-1 focus:ring-[#FF9F1C] outline-none transition-colors disabled:opacity-50"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider">Email đăng nhập</span>
              <div className="w-full bg-[#0B1220]/60 border border-[#1A2540] rounded-xl px-4 py-3 text-sm text-[#94A3B8] truncate">
                {data?.profile.email ?? user?.email ?? ''}
              </div>
              <p className="text-[11px] text-[#64748B]">Email là định danh đăng nhập nên không thể đổi tại đây.</p>
            </div>

            {notice && (
              <div
                role="status"
                className={`rounded-xl px-4 py-3 text-xs flex items-center gap-2 ${
                  notice.type === 'success'
                    ? 'bg-[#34D399]/10 border border-[#34D399]/30 text-[#34D399]'
                    : 'bg-[#F87171]/10 border border-[#F87171]/30 text-[#F87171]'
                }`}
              >
                {notice.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                <span>{notice.text}</span>
              </div>
            )}

            <button type="submit" disabled={saving || !data} className="btn-primary">
              {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </form>
        </section>

        {/* Lối tắt */}
        <section className="glass rounded-3xl p-6 space-y-3">
          <h2 className="text-lg font-bold mb-1">Bắt đầu nhanh</h2>
          <QuickLink href="/create" icon={Sparkles} title="Tạo video mới" desc="Chọn dịch vụ và bắt đầu" />
          <QuickLink href="/dashboard" icon={LayoutDashboard} title="Bảng điều khiển" desc="Theo dõi tác vụ đang chạy" />
          <QuickLink href="/pricing" icon={Coins} title="Nạp thêm credit" desc="Xem các gói credit" />
          <QuickLink href="/products" icon={Film} title="Sản phẩm & động cơ" desc="So sánh các động cơ tạo video" />
        </section>
      </div>
    </div>
  );
}

function QuickLink({
  href,
  icon: Icon,
  title,
  desc,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 p-3 rounded-2xl border border-[#26324D] bg-[#0B1220]/50 hover:border-[#FF9F1C]/50 hover:bg-[#1A2540]/60 transition-colors group"
    >
      <div className="w-9 h-9 rounded-xl bg-[#121B2E] border border-[#26324D] text-[#FF9F1C] flex items-center justify-center shrink-0">
        <Icon className="w-4 h-4" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold">{title}</div>
        <div className="text-xs text-[#94A3B8] truncate">{desc}</div>
      </div>
    </Link>
  );
}
