'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import AuthGate from '@/components/AuthGate';
import SaveBar, { InlineNotice, useSaveShortcut, useUnsavedChangesGuard, type Notice } from '@/components/settings/SaveBar';
import { useSession, displayNameOf, initialsOf } from '@/hooks/use-session';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import PlanOverview from '@/components/tokens/PlanOverview';
import TokenLedger from '@/components/tokens/TokenLedger';
import type { TokenBreakdown, TokenLedgerEntry } from '@/lib/tokens/types';
import {
  AVATAR_COLORS,
  MAX_BIO_LENGTH,
  MAX_NICHES,
  NICHES,
  resolveSettings,
  type AvatarColor,
  type Niche,
  type UserSettings,
} from '@/lib/validations/profile';
import {
  Coins,
  CheckCircle2,
  Loader2,
  Film,
  Settings,
  LayoutDashboard,
  Sparkles,
  ShieldCheck,
  Mail,
  CalendarDays,
  AlertCircle,
  Quote,
  Palette,
  Tags,
  TrendingUp,
  History,
  Lightbulb,
  Check,
  Pencil,
  type LucideIcon,
} from 'lucide-react';

type JobStatus = 'queued' | 'running' | 'done' | 'failed' | 'cancelled' | 'refunded';

interface RecentJob {
  id: string;
  prompt: string;
  status: JobStatus;
  credit_cost: number;
  created_at: string;
}

interface ProfileData {
  profile: { id: string; email: string; role: 'customer' | 'admin'; display_name: string | null; created_at: string };
  settings: UserSettings;
  resolvedSettings: ReturnType<typeof resolveSettings>;
  stats: { total: number; done: number; active: number; failed: number };
  recent: RecentJob[];
  balance: number;
  breakdown: TokenBreakdown;
  ledger: TokenLedgerEntry[];
}

/** Phần cá nhân hóa có thể sửa trên trang này. */
interface PersonalDraft {
  name: string;
  bio: string;
  niches: Niche[];
  avatarColor: AvatarColor;
}

const STATUS_LABEL: Record<JobStatus, { label: string; tone: string }> = {
  queued: { label: 'Chờ xử lý', tone: 'text-[#94A3B8] bg-[#94A3B8]/10' },
  running: { label: 'Đang tạo', tone: 'text-[#FBBF24] bg-[#FBBF24]/10' },
  done: { label: 'Hoàn thành', tone: 'text-[#34D399] bg-[#34D399]/10' },
  failed: { label: 'Lỗi', tone: 'text-[#F87171] bg-[#F87171]/10' },
  cancelled: { label: 'Đã hủy', tone: 'text-[#94A3B8] bg-[#94A3B8]/10' },
  refunded: { label: 'Đã hoàn token', tone: 'text-[#60A5FA] bg-[#60A5FA]/10' },
};

const RATIO_LABEL: Record<string, string> = { '9:16': 'Dọc 9:16', '16:9': 'Ngang 16:9', '1:1': 'Vuông 1:1' };

const SECTION_CLASS = 'glass rounded-3xl p-6 sm:p-8';

export default function ProfilePage() {
  return (
    <AuthGate
      next="/profile"
      title="Đăng nhập để xem hồ sơ"
      description="Hồ sơ, gói token và thống kê tác vụ chỉ hiển thị cho chủ tài khoản."
    >
      <ProfileContent />
    </AuthGate>
  );
}

function ProfileContent() {
  const { user } = useSession();
  const [data, setData] = useState<ProfileData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saved, setSaved] = useState<PersonalDraft>({ name: '', bio: '', niches: [], avatarColor: 'amber' });
  const [draft, setDraft] = useState<PersonalDraft>(saved);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [greeting, setGreeting] = useState('Chào bạn');

  // Lời chào theo giờ hiện tại. Đặt sau khi mount để tránh lệch nội dung giữa máy chủ và trình duyệt.
  useEffect(() => {
    setGreeting(greetingFor(new Date().getHours()));
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/profile', { cache: 'no-store' })
      .then(async (res) => {
        const body = await res.json().catch(() => null);
        if (cancelled) return;
        if (!res.ok) {
          setLoadError(body?.error?.message ?? 'Không tải được hồ sơ.');
          return;
        }
        const payload = body as ProfileData;
        const s = resolveSettings(payload.settings);
        const initial: PersonalDraft = {
          name: payload.profile.display_name ?? '',
          bio: s.bio,
          niches: s.niches,
          avatarColor: s.avatarColor,
        };
        setData({ ...payload, resolvedSettings: s });
        setSaved(initial);
        setDraft(initial);
      })
      .catch(() => {
        if (!cancelled) setLoadError('Lỗi kết nối. Vui lòng thử lại.');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(saved), [draft, saved]);

  useUnsavedChangesGuard(dirty);

  const shownName = data?.profile.display_name || displayNameOf(user) || '';
  const firstName = shownName.trim().split(/\s+/).pop() ?? '';

  const hasCustomColor = data?.settings.avatarColor !== undefined;
  const completeness = [
    { label: 'Tên hiển thị', done: Boolean(data?.profile.display_name) },
    { label: 'Giới thiệu ngắn', done: saved.bio.length > 0 },
    { label: 'Lĩnh vực sáng tạo', done: saved.niches.length > 0 },
    { label: 'Màu avatar riêng', done: hasCustomColor },
  ];
  const completeCount = completeness.filter((c) => c.done).length;
  const completePercent = Math.round((completeCount / completeness.length) * 100);

  const toggleNiche = (value: Niche) =>
    setDraft((d) => {
      if (d.niches.includes(value)) return { ...d, niches: d.niches.filter((n) => n !== value) };
      if (d.niches.length >= MAX_NICHES) return d;
      return { ...d, niches: [...d.niches, value] };
    });

  const saveProfile = async () => {
    if (!dirty || saving || !data) return;
    const name = draft.name.trim();
    if (name.length < 2) {
      setNotice({ type: 'error', text: 'Tên hiển thị cần ít nhất 2 ký tự.' });
      return;
    }
    const next: PersonalDraft = { name, bio: draft.bio.trim(), niches: draft.niches, avatarColor: draft.avatarColor };

    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          display_name: next.name,
          settings: { bio: next.bio, niches: next.niches, avatarColor: next.avatarColor },
        }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setNotice({ type: 'error', text: body?.error?.message ?? 'Không lưu được thay đổi.' });
        return;
      }
      // Đồng bộ tên trong phiên đăng nhập để avatar trên thanh điều hướng đổi theo ngay
      await createSupabaseBrowserClient()
        .auth.updateUser({ data: { full_name: next.name } })
        .catch(() => undefined);

      setSaved(next);
      setDraft(next);
      setData((prev) =>
        prev
          ? {
              ...prev,
              profile: { ...prev.profile, display_name: next.name },
              resolvedSettings: { ...prev.resolvedSettings, bio: next.bio, niches: next.niches, avatarColor: next.avatarColor },
              settings: { ...prev.settings, bio: next.bio, niches: next.niches, avatarColor: next.avatarColor },
            }
          : prev
      );
      setNotice({ type: 'success', text: 'Đã lưu hồ sơ cá nhân.' });
    } catch {
      setNotice({ type: 'error', text: 'Lỗi kết nối. Vui lòng thử lại.' });
    } finally {
      setSaving(false);
    }
  };

  useSaveShortcut(() => void saveProfile(), dirty);

  const discard = () => {
    setDraft(saved);
    setNotice(null);
  };

  if (loadError) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20">
        <div role="alert" className="glass rounded-2xl p-6 flex items-start gap-3 text-sm text-[#F87171]">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{loadError}</span>
        </div>
      </div>
    );
  }

  const created = data ? new Date(data.profile.created_at).toLocaleDateString('vi-VN') : '';
  const finished = (data?.stats.done ?? 0) + (data?.stats.failed ?? 0);
  const successRate = data && finished > 0 ? `${Math.round((data.stats.done / finished) * 100)}%` : '—';

  const stats: Array<{ label: string; value: React.ReactNode; icon: LucideIcon; tone: string; spin?: boolean }> = [
    { label: 'Số dư token', value: data?.balance?.toLocaleString('vi-VN') ?? '—', icon: Coins, tone: 'text-[#FF9F1C]' },
    { label: 'Video hoàn thành', value: data?.stats.done ?? '—', icon: CheckCircle2, tone: 'text-[#34D399]' },
    { label: 'Tỷ lệ thành công', value: successRate, icon: TrendingUp, tone: 'text-[#60A5FA]' },
    {
      label: 'Đang xử lý',
      value: data?.stats.active ?? '—',
      icon: Loader2,
      tone: 'text-[#FBBF24]',
      spin: Boolean(data?.stats.active),
    },
  ];

  const primaryNiche = NICHES.find((n) => n.value === saved.niches[0]);

  return (
    <div className="w-full px-4 sm:px-6 lg:px-10 2xl:px-14 py-8 pb-28 space-y-6 animate-fade-up">
      {/* Thẻ hồ sơ */}
      <section aria-labelledby="ho-so-title" className={`${SECTION_CLASS} grid gap-6 lg:grid-cols-[1fr_280px] lg:items-center`}>
        <div className="flex min-w-0 flex-col gap-6 sm:flex-row sm:items-center">
          {data ? (
            <ProfileAvatar name={shownName} colorValue={saved.avatarColor} size="xl" />
          ) : (
            <div className="h-24 w-24 shrink-0 rounded-full bg-[#1A2540] animate-pulse" aria-hidden />
          )}
          <div className="min-w-0 flex-1 space-y-2">
            {data && (
              <p className="text-sm text-[#94A3B8]">
                {greeting}
                {firstName ? `, ${firstName}` : ''}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <h1 id="ho-so-title" className="truncate text-2xl font-bold sm:text-3xl">
                {shownName || 'Đang tải...'}
              </h1>
              {data?.profile.role === 'admin' ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FF9F1C]/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#FF9F1C]">
                  <ShieldCheck className="w-3.5 h-3.5" /> Quản trị viên
                </span>
              ) : (
                <span className="rounded-full bg-[#34D399]/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#34D399]">
                  Thành viên
                </span>
              )}
            </div>

            {saved.bio ? (
              <p className="flex items-start gap-2 text-sm italic text-[#CBD5E1]">
                <Quote className="w-4 h-4 shrink-0 mt-0.5 text-[#FF9F1C]" />
                <span className="break-words">{saved.bio}</span>
              </p>
            ) : (
              <p className="text-xs text-[#64748B]">Chưa có giới thiệu. Thêm vài dòng bên dưới để hồ sơ thêm cá tính.</p>
            )}

            <div className="flex flex-col gap-x-6 gap-y-2 pt-1 text-sm text-[#94A3B8] sm:flex-row sm:flex-wrap">
              <span className="inline-flex min-w-0 items-center gap-2">
                <Mail className="w-4 h-4 shrink-0" aria-hidden />
                <span className="truncate">{data?.profile.email ?? user?.email}</span>
              </span>
              {created && (
                <span className="inline-flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 shrink-0" aria-hidden /> Tham gia {created}
                </span>
              )}
              {primaryNiche && (
                <span className="inline-flex items-center gap-2">
                  <Tags className="w-4 h-4 shrink-0" aria-hidden />{' '}
                  {saved.niches
                    .map((n) => NICHES.find((x) => x.value === n)?.label)
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Mức hoàn thiện hồ sơ */}
        <div className="space-y-4 rounded-2xl border border-[#26324D] bg-[#0B1220]/50 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]">Hoàn thiện hồ sơ</span>
            <span className="text-sm font-bold tabular-nums text-[#FF9F1C]">{data ? `${completePercent}%` : '—'}</span>
          </div>
          <div
            className="h-2 overflow-hidden rounded-full bg-[#1A2540]"
            role="progressbar"
            aria-valuenow={completePercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Mức hoàn thiện hồ sơ"
          >
            <div className="h-full rounded-full bg-[#FF9F1C] transition-[width] duration-500" style={{ width: `${completePercent}%` }} />
          </div>
          <ul className="space-y-2 text-xs">
            {completeness.map((item) => (
              <li key={item.label} className={`flex items-center gap-2 ${item.done ? 'text-[#CBD5E1]' : 'text-[#64748B]'}`}>
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                    item.done ? 'bg-[#34D399]/15 text-[#34D399]' : 'bg-[#1A2540] text-[#64748B]'
                  }`}
                >
                  {item.done && <Check className="w-3 h-3" />}
                </span>
                {item.label}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Gói & token */}
      <PlanOverview breakdown={data?.breakdown ?? null} />

      {/* Thống kê */}
      <section aria-label="Thống kê" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, tone, spin }) => (
          <div key={label} className="glass rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#94A3B8]">{label}</span>
              <Icon className={`w-4 h-4 ${tone} ${spin ? 'animate-spin' : ''}`} aria-hidden />
            </div>
            <div className="mt-3 text-2xl font-bold tabular-nums sm:text-3xl">{value}</div>
          </div>
        ))}
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-3">
        {/* Chỉnh sửa hồ sơ cá nhân */}
        <section id="chinh-sua" aria-labelledby="thong-tin-title" className={`${SECTION_CLASS} scroll-mt-24 lg:col-span-2`}>
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FF9F1C]/10 text-[#FF9F1C]">
              <Pencil className="w-5 h-5" aria-hidden />
            </div>
            <div>
              <h2 id="thong-tin-title" className="text-lg font-bold">
                Thông tin cá nhân
              </h2>
              <p className="mt-0.5 text-xs text-[#94A3B8]">Tên, giới thiệu và phong cách hiển thị trên hồ sơ của bạn.</p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void saveProfile();
            }}
            className="mt-6 space-y-6"
          >
            {/* Tên hiển thị */}
            <div className="space-y-1.5">
              <label htmlFor="display-name" className="block text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]">
                Tên hiển thị
              </label>
              <input
                id="display-name"
                value={draft.name}
                onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                maxLength={60}
                disabled={!data}
                autoComplete="name"
                placeholder="Nhập tên của bạn"
                className="w-full rounded-xl border border-[#26324D] bg-[#0B1220] px-4 py-3 text-sm text-[#F8FAFC] placeholder-[#64748B] outline-none transition-colors focus:border-[#FF9F1C] focus:ring-1 focus:ring-[#FF9F1C] disabled:opacity-50"
              />
            </div>

            {/* Giới thiệu */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="bio" className="block text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]">
                  Giới thiệu ngắn
                </label>
                <span className={`text-[11px] tabular-nums ${draft.bio.length >= MAX_BIO_LENGTH ? 'text-[#FBBF24]' : 'text-[#64748B]'}`}>
                  {draft.bio.length}/{MAX_BIO_LENGTH}
                </span>
              </div>
              <textarea
                id="bio"
                value={draft.bio}
                onChange={(e) => setDraft((d) => ({ ...d, bio: e.target.value.slice(0, MAX_BIO_LENGTH) }))}
                disabled={!data}
                rows={3}
                placeholder="Bạn làm nội dung về gì? Ví dụ: Review đồ gia dụng cho gia đình trẻ."
                className="w-full resize-none rounded-xl border border-[#26324D] bg-[#0B1220] px-4 py-3 text-sm text-[#F8FAFC] placeholder-[#64748B] outline-none transition-colors focus:border-[#FF9F1C] focus:ring-1 focus:ring-[#FF9F1C] disabled:opacity-50"
              />
            </div>

            {/* Lĩnh vực */}
            <fieldset className="space-y-2.5" disabled={!data}>
              <legend className="mb-2.5 flex w-full items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]">Lĩnh vực sáng tạo</span>
                <span className="text-[11px] text-[#64748B]">
                  Đã chọn {draft.niches.length}/{MAX_NICHES}
                </span>
              </legend>
              <div className="flex flex-wrap gap-2">
                {NICHES.map((niche) => {
                  const selected = draft.niches.includes(niche.value);
                  const blocked = !selected && draft.niches.length >= MAX_NICHES;
                  return (
                    <button
                      key={niche.value}
                      type="button"
                      aria-pressed={selected}
                      disabled={blocked}
                      onClick={() => toggleNiche(niche.value)}
                      className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-40 ${
                        selected
                          ? 'border-[#FF9F1C] bg-[#FF9F1C]/15 text-[#FF9F1C]'
                          : 'border-[#26324D] bg-[#0B1220]/50 text-[#94A3B8] hover:border-[#3a4b73] hover:text-[#CBD5E1]'
                      }`}
                    >
                      {niche.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* Màu avatar */}
            <fieldset className="space-y-2.5" disabled={!data}>
              <legend className="mb-2.5 flex w-full items-center gap-2">
                <Palette className="w-3.5 h-3.5 text-[#94A3B8]" aria-hidden />
                <span className="text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]">Màu avatar</span>
              </legend>
              <div className="flex flex-wrap items-center gap-3">
                {AVATAR_COLORS.map((c) => {
                  const selected = draft.avatarColor === c.value;
                  return (
                    <button
                      key={c.value}
                      type="button"
                      aria-pressed={selected}
                      aria-label={c.label}
                      title={c.label}
                      onClick={() => setDraft((d) => ({ ...d, avatarColor: c.value }))}
                      className={`h-9 w-9 rounded-full outline-none transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-[#FF9F1C] ${
                        selected ? 'ring-2 ring-[#F8FAFC] ring-offset-2 ring-offset-[#121B2E]' : ''
                      }`}
                      style={{ background: `linear-gradient(135deg, ${c.from}, ${c.to})` }}
                    />
                  );
                })}
                <span className="ml-1 text-xs text-[#64748B]">{AVATAR_COLORS.find((c) => c.value === draft.avatarColor)?.label}</span>
              </div>
            </fieldset>

            {/* Email (chỉ đọc) */}
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]">Email đăng nhập</span>
              <div className="w-full truncate rounded-xl border border-[#1A2540] bg-[#0B1220]/60 px-4 py-3 text-sm text-[#94A3B8]">
                {data?.profile.email ?? user?.email ?? ''}
              </div>
              <p className="text-[11px] text-[#64748B]">Email là định danh đăng nhập nên không thể đổi tại đây.</p>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-[#26324D] pt-4">
              <InlineNotice notice={notice} />
              {!notice && dirty && <span className="hidden text-xs text-[#FBBF24] sm:inline">Thay đổi chưa lưu</span>}
            </div>
          </form>
        </section>

        <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start">
          {/* Gợi ý theo lĩnh vực */}
          <section aria-labelledby="goi-y-title" className={`${SECTION_CLASS} space-y-3 p-6`}>
            <div className="flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-[#FBBF24]" aria-hidden />
              <h2 id="goi-y-title" className="text-base font-bold">
                Gợi ý cho bạn
              </h2>
            </div>
            {primaryNiche ? (
              <>
                <p className="text-sm leading-relaxed text-[#CBD5E1]">{primaryNiche.tip}</p>
                <p className="text-[11px] text-[#64748B]">Dựa trên lĩnh vực {primaryNiche.label}.</p>
              </>
            ) : (
              <p className="text-sm leading-relaxed text-[#94A3B8]">
                Chọn lĩnh vực sáng tạo để nhận gợi ý phù hợp với nội dung của bạn.{' '}
                <a href="#chinh-sua" className="text-[#FF9F1C] hover:underline">
                  Chọn ngay
                </a>
              </p>
            )}
          </section>

          {/* Cài đặt mặc định (chỉ xem, sửa ở trang Cài đặt) */}
          <section aria-labelledby="mac-dinh-tom-tat" className={`${SECTION_CLASS} space-y-3 p-6`}>
            <div className="flex items-center justify-between">
              <h2 id="mac-dinh-tom-tat" className="text-base font-bold">
                Mặc định khi tạo video
              </h2>
              <Link href="/settings" className="text-xs text-[#FF9F1C] hover:underline">
                Sửa
              </Link>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-[#26324D] bg-[#0B1220]/50 p-3">
                <dt className="text-[#94A3B8]">Tỷ lệ</dt>
                <dd className="mt-1 text-sm font-semibold">
                  {data ? RATIO_LABEL[data.resolvedSettings.defaultRatio] ?? data.resolvedSettings.defaultRatio : '—'}
                </dd>
              </div>
              <div className="rounded-xl border border-[#26324D] bg-[#0B1220]/50 p-3">
                <dt className="text-[#94A3B8]">Độ phân giải</dt>
                <dd className="mt-1 text-sm font-semibold">{data ? data.resolvedSettings.defaultResolution : '—'}</dd>
              </div>
            </dl>
          </section>

          {/* Lối tắt */}
          <section aria-labelledby="loi-tat-title" className={`${SECTION_CLASS} space-y-2 p-6`}>
            <h2 id="loi-tat-title" className="mb-2 text-base font-bold">
              Bắt đầu nhanh
            </h2>
            <QuickLink href="/create" icon={Sparkles} title="Tạo video mới" desc="Chọn dịch vụ và bắt đầu" />
            <QuickLink href="/dashboard" icon={LayoutDashboard} title="Tác vụ của tôi" desc="Theo dõi tác vụ đang chạy" />
            <QuickLink href="/pricing" icon={Coins} title="Nạp thêm token" desc="Gói nạp và gói thành viên" />
            <QuickLink href="/products" icon={Film} title="Sản phẩm & động cơ" desc="So sánh các động cơ tạo video" />
            <QuickLink href="/settings" icon={Settings} title="Cài đặt" desc="Mặc định video và bảo mật" />
          </section>
        </aside>
      </div>

      {/* Hoạt động gần đây */}
      <section aria-labelledby="hoat-dong-title" className={`${SECTION_CLASS} space-y-5 sm:p-8`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#60A5FA]/10 text-[#60A5FA]">
              <History className="w-5 h-5" aria-hidden />
            </div>
            <div>
              <h2 id="hoat-dong-title" className="text-lg font-bold">
                Hoạt động gần đây
              </h2>
              <p className="mt-0.5 text-xs text-[#94A3B8]">{data ? `${data.stats.total} tác vụ đã tạo` : 'Đang tải...'}</p>
            </div>
          </div>
          <Link href="/dashboard" className="btn-secondary btn-sm self-start sm:self-center">
            Xem tất cả
          </Link>
        </div>

        {!data ? (
          <div className="space-y-3" aria-hidden>
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-14 rounded-2xl bg-[#1A2540]/60 animate-pulse" />
            ))}
          </div>
        ) : data.recent.length === 0 ? (
          <div className="space-y-3 rounded-2xl border border-dashed border-[#26324D] p-8 text-center">
            <p className="text-sm text-[#94A3B8]">Bạn chưa tạo tác vụ nào. Video đầu tiên sẽ xuất hiện ở đây.</p>
            <Link href="/create" className="btn-primary btn-sm inline-flex">
              <Sparkles className="w-4 h-4" /> Tạo video đầu tiên
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-[#26324D]">
            {data.recent.map((job) => {
              const status = STATUS_LABEL[job.status] ?? STATUS_LABEL.queued;
              return (
                <li key={job.id}>
                  <Link
                    href={`/jobs/${job.id}`}
                    className="-mx-2 flex items-center gap-4 rounded-xl px-2 py-3.5 transition-colors hover:bg-[#1A2540]/50"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm">{job.prompt || 'Tác vụ không có câu lệnh'}</p>
                      <p className="mt-0.5 text-[11px] text-[#64748B]">
                        {new Date(job.created_at).toLocaleString('vi-VN', {
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                        {' · '}
                        {job.credit_cost} token
                      </p>
                    </div>
                    <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${status.tone}`}>
                      {status.label}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Biến động token */}
      <TokenLedger entries={data ? data.ledger : null} />

      <SaveBar dirty={dirty} saving={saving} onSave={() => void saveProfile()} onDiscard={discard} />
    </div>
  );
}

/** Avatar với màu gradient người dùng chọn. Dùng inline style để tránh class Tailwind động bị bỏ sót. */
function ProfileAvatar({ name, colorValue, size }: { name: string; colorValue: AvatarColor; size: 'lg' | 'xl' }) {
  const c = AVATAR_COLORS.find((x) => x.value === colorValue) ?? AVATAR_COLORS[0];
  const sizeClass = size === 'xl' ? 'h-24 w-24 text-3xl' : 'h-14 w-14 text-lg';
  return (
    <div
      aria-hidden="true"
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full font-bold text-[#0B1220] shadow-lg`}
      style={{ background: `linear-gradient(135deg, ${c.from}, ${c.to})`, boxShadow: `0 10px 30px -10px ${c.from}` }}
    >
      {initialsOf(name)}
    </div>
  );
}

function greetingFor(hour: number) {
  if (hour < 5) return 'Chúc ngủ ngon';
  if (hour < 11) return 'Chào buổi sáng';
  if (hour < 14) return 'Chào buổi trưa';
  if (hour < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

function QuickLink({
  href,
  icon: Icon,
  title,
  desc,
}: {
  href: string;
  icon: LucideIcon;
  title: string;
  desc: string;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-2xl border border-[#26324D] bg-[#0B1220]/50 p-3 transition-colors hover:border-[#FF9F1C]/50 hover:bg-[#1A2540]/60"
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#26324D] bg-[#121B2E] text-[#FF9F1C]">
        <Icon className="w-4 h-4" aria-hidden />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold">{title}</div>
        <div className="truncate text-xs text-[#94A3B8]">{desc}</div>
      </div>
    </Link>
  );
}
