'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AuthGate from '@/components/AuthGate';
import { useSession } from '@/hooks/use-session';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { DEFAULT_SETTINGS, sanitizeSettings, type UserSettings } from '@/lib/validations/profile';
import { CheckCircle2, AlertCircle, Monitor, Clapperboard, LogOut, Mail, Info } from 'lucide-react';
import ApiKeysPanel from '@/components/settings/ApiKeysPanel';

const RATIO_OPTIONS: Array<{ value: '9:16' | '16:9' | '1:1'; label: string; hint: string; shape: string }> = [
  { value: '9:16', label: 'Dọc 9:16', hint: 'TikTok, Reels, Shorts', shape: 'w-6 h-10' },
  { value: '16:9', label: 'Ngang 16:9', hint: 'YouTube, website', shape: 'w-10 h-6' },
  { value: '1:1', label: 'Vuông 1:1', hint: 'Feed Facebook, Instagram', shape: 'w-8 h-8' },
];

const RESOLUTION_OPTIONS: Array<{ value: '720p' | '1080p'; label: string; hint: string }> = [
  { value: '720p', label: '720p', hint: 'Tiêu chuẩn, tiết kiệm credit' },
  { value: '1080p', label: '1080p', hint: 'Nét hơn, tốn thêm credit' },
];

export default function SettingsPage() {
  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />
      <main className="flex-1 bg-dots">
        <AuthGate
          next="/settings"
          title="Đăng nhập để đổi cài đặt"
          description="Cài đặt tạo video mặc định và bảo mật chỉ áp dụng cho chủ tài khoản."
        >
          <SettingsContent />
        </AuthGate>
      </main>
      <Footer />
    </div>
  );
}

function SettingsContent() {
  const router = useRouter();
  const { user } = useSession();
  const [saved, setSaved] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [draft, setDraft] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/profile')
      .then((r) => (r.ok ? r.json() : null))
      .then((body) => {
        if (cancelled || !body) return;
        const merged = { ...DEFAULT_SETTINGS, ...sanitizeSettings(body.settings) };
        setSaved(merged);
        setDraft(merged);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(saved), [draft, saved]);

  const save = async () => {
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings: draft }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setNotice({ type: 'error', text: body?.error?.message ?? 'Không lưu được cài đặt.' });
        return;
      }
      const merged = { ...DEFAULT_SETTINGS, ...sanitizeSettings(body.settings) };
      setSaved(merged);
      setDraft(merged);
      setNotice({ type: 'success', text: 'Đã lưu cài đặt. Áp dụng cho lần tạo video tiếp theo.' });
    } catch {
      setNotice({ type: 'error', text: 'Lỗi kết nối. Vui lòng thử lại.' });
    } finally {
      setSaving(false);
    }
  };

  const signOutEverywhere = async () => {
    if (!window.confirm('Đăng xuất khỏi tất cả thiết bị? Bạn sẽ cần đăng nhập lại ở mọi nơi.')) return;
    try {
      await createSupabaseBrowserClient().auth.signOut({ scope: 'global' });
    } finally {
      router.push('/');
      router.refresh();
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6 animate-fade-up">
      <div>
        <h1 className="text-3xl font-bold">Cài đặt</h1>
        <p className="text-sm text-[#94A3B8] mt-1">Tùy chỉnh cách tạo video và bảo mật tài khoản.</p>
      </div>

      {/* Mặc định khi tạo video */}
      <section className="glass rounded-3xl p-6 sm:p-8 space-y-7">
        <header className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FF9F1C]/10 text-[#FF9F1C] flex items-center justify-center shrink-0">
            <Clapperboard className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold">Mặc định khi tạo video</h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">Trang tạo video sẽ dùng các giá trị này nếu bạn không chọn khác.</p>
          </div>
        </header>

        <fieldset className="space-y-3" disabled={!loaded}>
          <legend className="text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-3">Tỷ lệ khung hình</legend>
          <div className="grid sm:grid-cols-3 gap-3">
            {RATIO_OPTIONS.map((opt) => {
              const selected = draft.defaultRatio === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setDraft((d) => ({ ...d, defaultRatio: opt.value }))}
                  className={`text-left rounded-2xl border p-4 transition-all ${
                    selected
                      ? 'border-[#FF9F1C] bg-[#FF9F1C]/10 shadow-md'
                      : 'border-[#26324D] bg-[#0B1220]/50 hover:border-[#3a4b73]'
                  }`}
                >
                  <div className="h-12 flex items-center justify-center mb-3">
                    <div className={`${opt.shape} rounded-md border-2 ${selected ? 'border-[#FF9F1C] bg-[#FF9F1C]/20' : 'border-[#475569] bg-[#1A2540]'}`} />
                  </div>
                  <div className="text-sm font-semibold">{opt.label}</div>
                  <div className="text-[11px] text-[#94A3B8] mt-0.5">{opt.hint}</div>
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="space-y-3" disabled={!loaded}>
          <legend className="text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-3">Độ phân giải</legend>
          <div className="grid sm:grid-cols-2 gap-3">
            {RESOLUTION_OPTIONS.map((opt) => {
              const selected = draft.defaultResolution === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setDraft((d) => ({ ...d, defaultResolution: opt.value }))}
                  className={`text-left rounded-2xl border p-4 transition-all ${
                    selected
                      ? 'border-[#FF9F1C] bg-[#FF9F1C]/10'
                      : 'border-[#26324D] bg-[#0B1220]/50 hover:border-[#3a4b73]'
                  }`}
                >
                  <div className="text-sm font-semibold">{opt.label}</div>
                  <div className="text-[11px] text-[#94A3B8] mt-0.5">{opt.hint}</div>
                </button>
              );
            })}
          </div>
          <p className="flex items-start gap-2 text-[11px] text-[#64748B]">
            <Info className="w-3.5 h-3.5 shrink-0 mt-px" />
            Pika H3 Flex và LTX luôn xuất ở mức tương đương 720p nên được tính như 720p, không phụ thuộc lựa chọn này.
          </p>
        </fieldset>

        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-[#26324D]">
          <div aria-live="polite" className="min-h-[1.25rem]">
            {notice && (
              <span className={`inline-flex items-center gap-1.5 text-xs ${notice.type === 'success' ? 'text-[#34D399]' : 'text-[#F87171]'}`}>
                {notice.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                {notice.text}
              </span>
            )}
            {!notice && dirty && <span className="text-xs text-[#FBBF24]">Bạn có thay đổi chưa lưu.</span>}
          </div>
          <div className="flex gap-2 justify-end">
            {dirty && (
              <button type="button" onClick={() => setDraft(saved)} className="btn-secondary btn-sm">
                Hoàn tác
              </button>
            )}
            <button type="button" onClick={save} disabled={!dirty || saving} className="btn-primary btn-sm">
              {saving ? 'Đang lưu...' : 'Lưu cài đặt'}
            </button>
          </div>
        </div>
      </section>

      {/* API riêng (khóa /api/v1) */}
      <ApiKeysPanel />

      {/* Tài khoản & bảo mật */}
      <section className="glass rounded-3xl p-6 sm:p-8 space-y-5">
        <header className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#34D399]/10 text-[#34D399] flex items-center justify-center shrink-0">
            <Monitor className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold">Tài khoản và bảo mật</h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">Quản lý phiên đăng nhập trên các thiết bị.</p>
          </div>
        </header>

        <div className="flex items-center gap-3 rounded-2xl border border-[#26324D] bg-[#0B1220]/50 p-4">
          <Mail className="w-4 h-4 text-[#94A3B8] shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="text-xs text-[#94A3B8]">Email đăng nhập</div>
            <div className="text-sm truncate">{user?.email ?? '—'}</div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-[#26324D] bg-[#0B1220]/50 p-4">
          <div>
            <div className="text-sm font-semibold">Quyền đối với dữ liệu cá nhân</div>
            <p className="text-xs text-[#94A3B8] mt-0.5">Yêu cầu xem, chỉnh sửa hoặc xóa dữ liệu. Chúng tôi phản hồi qua email đăng nhập của bạn.</p>
          </div>
          <a
            href={`mailto:hotro@sonnestra.vn?subject=${encodeURIComponent('Yêu cầu dữ liệu cá nhân')}&body=${encodeURIComponent(`Tài khoản: ${user?.email ?? ''}\nYêu cầu (xem / sửa / xóa):\n`)}`}
            className="btn-secondary btn-sm shrink-0"
          >
            Gửi yêu cầu
          </a>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-[#26324D] bg-[#0B1220]/50 p-4">
          <div>
            <div className="text-sm font-semibold">Lựa chọn cookie phân tích</div>
            <p className="text-xs text-[#94A3B8] mt-0.5">Thay đổi lại lựa chọn đã đưa ra trên banner cookie.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              try {
                window.localStorage.removeItem('sn_cookie_consent');
              } catch {
                // bỏ qua
              }
              window.location.reload();
            }}
            className="btn-secondary btn-sm shrink-0"
          >
            Đặt lại cookie
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-[#F87171]/25 bg-[#F87171]/5 p-4">
          <div>
            <div className="text-sm font-semibold">Đăng xuất khỏi mọi thiết bị</div>
            <p className="text-xs text-[#94A3B8] mt-0.5">Dùng khi bạn đăng nhập trên máy công cộng hoặc nghi ngờ tài khoản bị truy cập trái phép.</p>
          </div>
          <button type="button" onClick={signOutEverywhere} className="btn-danger btn-sm shrink-0">
            <LogOut className="w-4 h-4" /> Đăng xuất tất cả
          </button>
        </div>
      </section>
    </div>
  );
}
