'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AuthGate from '@/components/AuthGate';
import ApiKeysSection from '@/components/settings/ApiKeysSection';
import SaveBar, {
  InlineNotice,
  useSaveShortcut,
  useUnsavedChangesGuard,
  type Notice,
} from '@/components/settings/SaveBar';
import SettingsRow, { SettingsItem, SettingsList } from '@/components/settings/SettingsRow';
import { useSession } from '@/hooks/use-session';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { resolveSettings, type UserSettings } from '@/lib/validations/profile';
import { AlertCircle, RotateCcw } from 'lucide-react';

/** Chỉ hai tùy chọn này được lưu từ trang Cài đặt. Các khóa khác (bio, lĩnh vực, màu avatar) do trang Hồ sơ quản lý. */
type VideoDefaults = Pick<Required<UserSettings>, 'defaultRatio' | 'defaultResolution'>;
type Ratio = VideoDefaults['defaultRatio'];
type Resolution = VideoDefaults['defaultResolution'];

const RATIO_OPTIONS: Array<{ value: Ratio; label: string; hint: string; glyph: string }> = [
  { value: '9:16', label: 'Dọc 9:16', hint: 'TikTok, Reels, Shorts', glyph: 'h-5 w-3' },
  { value: '16:9', label: 'Ngang 16:9', hint: 'YouTube, website', glyph: 'h-3 w-5' },
  { value: '1:1', label: 'Vuông 1:1', hint: 'Facebook, Instagram', glyph: 'h-4 w-4' },
];

const RESOLUTION_OPTIONS: Array<{ value: Resolution; label: string; hint: string }> = [
  { value: '720p', label: '720p', hint: 'Tiêu chuẩn, tiết kiệm token' },
  { value: '1080p', label: '1080p', hint: 'Nét hơn, tốn thêm token' },
];

const SECTIONS = [
  { id: 'mac-dinh', label: 'Mặc định video' },
  { id: 'api', label: 'API key' },
  { id: 'bao-mat', label: 'Bảo mật' },
  { id: 'du-lieu', label: 'Dữ liệu & riêng tư' },
];

function pickVideoDefaults(s: Required<UserSettings>): VideoDefaults {
  return { defaultRatio: s.defaultRatio, defaultResolution: s.defaultResolution };
}

export default function SettingsPage() {
  return (
    <AuthGate
      next="/settings"
      title="Đăng nhập để đổi cài đặt"
      description="Cài đặt tạo video mặc định và bảo mật chỉ áp dụng cho chủ tài khoản."
    >
      <SettingsContent />
    </AuthGate>
  );
}

function SettingsContent() {
  const router = useRouter();
  const { user } = useSession();

  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [saved, setSaved] = useState<VideoDefaults | null>(null);
  const [draft, setDraft] = useState<VideoDefaults | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    fetch('/api/profile?scope=settings', { cache: 'no-store' })
      .then(async (res) => {
        const body = await res.json().catch(() => null);
        if (cancelled) return;
        if (!res.ok) {
          setLoadError(body?.error?.message ?? 'Không tải được cài đặt.');
          setStatus('error');
          return;
        }
        const defaults = pickVideoDefaults(resolveSettings(body?.settings));
        setSaved(defaults);
        setDraft(defaults);
        setStatus('ready');
      })
      .catch(() => {
        if (cancelled) return;
        setLoadError('Lỗi kết nối. Vui lòng thử lại.');
        setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const dirty = useMemo(
    () =>
      saved !== null &&
      draft !== null &&
      (draft.defaultRatio !== saved.defaultRatio || draft.defaultResolution !== saved.defaultResolution),
    [draft, saved]
  );

  const save = useCallback(async () => {
    if (!draft || !dirty || saving) return;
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
      const next = pickVideoDefaults(resolveSettings(body?.settings));
      setSaved(next);
      setDraft(next);
      setNotice({ type: 'success', text: 'Đã lưu. Áp dụng cho lần tạo video tiếp theo.' });
    } catch {
      setNotice({ type: 'error', text: 'Lỗi kết nối. Vui lòng thử lại.' });
    } finally {
      setSaving(false);
    }
  }, [draft, dirty, saving]);

  useSaveShortcut(() => void save(), dirty);
  useUnsavedChangesGuard(dirty);

  const discard = () => {
    if (!saved) return;
    setDraft(saved);
    setNotice(null);
  };

  const updateDraft = (patch: Partial<VideoDefaults>) => {
    setDraft((d) => (d ? { ...d, ...patch } : d));
    setNotice(null);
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
    <div className="w-full px-4 pb-28 pt-8 animate-fade-up sm:px-6 lg:px-10 2xl:px-14">
      <header className="flex flex-col gap-3 border-b border-[#1E293B] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Cài đặt</h1>
          <p className="mt-1 text-sm text-[#94A3B8]">Mặc định khi tạo video, khóa API và bảo mật tài khoản.</p>
        </div>
        <Link href="/profile" className="btn-secondary btn-sm self-start sm:self-auto">
          Xem hồ sơ
        </Link>
      </header>

      <div className="grid gap-8 pt-2 lg:grid-cols-[200px_minmax(0,1fr)] xl:gap-12">
        <nav
          aria-label="Mục cài đặt"
          className="-mx-1 flex gap-1 overflow-x-auto px-1 lg:sticky lg:top-20 lg:mx-0 lg:flex-col lg:self-start lg:overflow-visible lg:px-0"
        >
          {SECTIONS.map(({ id, label }) => (
            <a
              key={id}
              href={`#${id}`}
              className="shrink-0 rounded-lg px-3 py-2 text-sm text-[#94A3B8] transition-colors hover:bg-[#121B2E] hover:text-[#F8FAFC]"
            >
              {label}
            </a>
          ))}
        </nav>

        <div className="min-w-0 divide-y divide-[#1E293B]">
          {/* Mặc định khi tạo video */}
          <SettingsRow
            id="mac-dinh"
            title="Mặc định video"
            desc="Trang tạo video dùng các giá trị này nếu bạn không chọn khác."
          >
            {status === 'loading' && (
              <div className="space-y-3" aria-busy="true" aria-label="Đang tải cài đặt">
                <div className="grid gap-2 sm:grid-cols-3">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="h-16 animate-pulse rounded-xl bg-[#121B2E]" />
                  ))}
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {[0, 1].map((i) => (
                    <div key={i} className="h-16 animate-pulse rounded-xl bg-[#121B2E]" />
                  ))}
                </div>
              </div>
            )}

            {status === 'error' && (
              <div role="alert" className="flex flex-col gap-3 rounded-xl border border-[#F87171]/25 p-4 sm:flex-row sm:items-center sm:justify-between">
                <span className="inline-flex items-center gap-2 text-sm text-[#F87171]">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {loadError}
                </span>
                <button type="button" onClick={() => setReloadKey((k) => k + 1)} className="btn-secondary btn-sm self-start sm:self-auto">
                  <RotateCcw className="h-3.5 w-3.5" /> Thử lại
                </button>
              </div>
            )}

            {status === 'ready' && draft && (
              <>
                <fieldset className="space-y-2">
                  <legend className="mb-2 text-xs font-medium text-[#CBD5E1]">Tỷ lệ khung hình</legend>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {RATIO_OPTIONS.map((opt) => (
                      <ChoiceCard
                        key={opt.value}
                        name="defaultRatio"
                        value={opt.value}
                        checked={draft.defaultRatio === opt.value}
                        onSelect={() => updateDraft({ defaultRatio: opt.value })}
                        label={opt.label}
                        hint={opt.hint}
                        glyph={<span className={`${opt.glyph} rounded-sm border-2 border-current`} />}
                      />
                    ))}
                  </div>
                </fieldset>

                <fieldset className="space-y-2">
                  <legend className="mb-2 text-xs font-medium text-[#CBD5E1]">Độ phân giải</legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {RESOLUTION_OPTIONS.map((opt) => (
                      <ChoiceCard
                        key={opt.value}
                        name="defaultResolution"
                        value={opt.value}
                        checked={draft.defaultResolution === opt.value}
                        onSelect={() => updateDraft({ defaultResolution: opt.value })}
                        label={opt.label}
                        hint={opt.hint}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-[#64748B]">
                    Pika H3 Flex và LTX luôn xuất ở mức tương đương 720p nên được tính như 720p, không phụ thuộc lựa chọn này.
                  </p>
                </fieldset>
              </>
            )}

            <InlineNotice notice={notice} />
          </SettingsRow>

          {/* API key */}
          <ApiKeysSection />

          {/* Bảo mật */}
          <SettingsRow id="bao-mat" title="Bảo mật" desc="Email đăng nhập và phiên làm việc trên các thiết bị.">
            <SettingsList>
              <SettingsItem label="Email đăng nhập" desc={user?.email ?? '—'} action={<span className="text-[11px] text-[#475569]">Không thể đổi</span>} />
              <SettingsItem
                label="Đăng xuất khỏi mọi thiết bị"
                desc="Dùng khi đăng nhập trên máy công cộng hoặc nghi tài khoản bị truy cập trái phép."
                action={
                  <button type="button" onClick={signOutEverywhere} className="btn-danger btn-sm">
                    Đăng xuất tất cả
                  </button>
                }
              />
            </SettingsList>
          </SettingsRow>

          {/* Dữ liệu & riêng tư */}
          <SettingsRow id="du-lieu" title="Dữ liệu & riêng tư" desc="Quyền đối với dữ liệu cá nhân và lựa chọn cookie.">
            <SettingsList>
              <SettingsItem
                label="Yêu cầu dữ liệu cá nhân"
                desc="Xem, chỉnh sửa hoặc xóa dữ liệu. Phản hồi qua email đăng nhập."
                action={
                  <a
                    href={`mailto:hotro@sonnestra.vn?subject=${encodeURIComponent('Yêu cầu dữ liệu cá nhân')}&body=${encodeURIComponent(
                      `Tài khoản: ${user?.email ?? ''}\nYêu cầu (xem / sửa / xóa):\n`
                    )}`}
                    className="btn-secondary btn-sm"
                  >
                    Gửi yêu cầu
                  </a>
                }
              />
              <SettingsItem
                label="Lựa chọn cookie phân tích"
                desc="Đưa ra lại lựa chọn trên banner cookie."
                action={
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
                    className="btn-secondary btn-sm"
                  >
                    Đặt lại cookie
                  </button>
                }
              />
            </SettingsList>
          </SettingsRow>
        </div>
      </div>

      <SaveBar dirty={dirty} saving={saving} onSave={() => void save()} onDiscard={discard} />
    </div>
  );
}

/** Lựa chọn dạng thẻ gọn dùng radio thật, hỗ trợ bàn phím và trình đọc màn hình. */
function ChoiceCard({
  name,
  value,
  checked,
  onSelect,
  label,
  hint,
  glyph,
}: {
  name: string;
  value: string;
  checked: boolean;
  onSelect: () => void;
  label: string;
  hint: string;
  glyph?: React.ReactNode;
}) {
  return (
    <label className="group relative block cursor-pointer">
      <input type="radio" name={name} value={value} checked={checked} onChange={onSelect} className="peer sr-only" />
      <div
        className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[#FF9F1C] ${
          checked
            ? 'border-[#FF9F1C]/70 bg-[#FF9F1C]/[0.06] text-[#FF9F1C]'
            : 'border-[#1E293B] text-[#94A3B8] group-hover:border-[#334155]'
        }`}
      >
        {glyph && <span className="flex h-6 w-6 shrink-0 items-center justify-center">{glyph}</span>}
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-[#F8FAFC]">{label}</span>
          <span className="block truncate text-[11px] text-[#64748B]">{hint}</span>
        </span>
        <span
          aria-hidden
          className={`h-3.5 w-3.5 shrink-0 rounded-full border-2 ${
            checked ? 'border-[#FF9F1C] bg-[#FF9F1C] shadow-[inset_0_0_0_2px_#0A0F1A]' : 'border-[#334155]'
          }`}
        />
      </div>
    </label>
  );
}
