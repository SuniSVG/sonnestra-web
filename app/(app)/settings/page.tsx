'use client';
import { useLocalizePath } from '@/components/i18n/LocalizedLink';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from '@/components/i18n/LocalizedLink';
import { useRouter } from 'next/navigation';
import AuthGate from '@/components/AuthGate';
import ApiKeysSection from '@/components/settings/ApiKeysSection';
import DangerZone from '@/components/settings/DangerZone';
import SaveBar, {
  InlineNotice,
  useSaveShortcut,
  useUnsavedChangesGuard,
  type Notice,
} from '@/components/settings/SaveBar';
import SettingsRow, { SettingsItem, SettingsList } from '@/components/settings/SettingsRow';
import { useT } from '@/components/i18n/LocaleProvider';
import { ARTES_PREF_EVENT, readArtesPref, writeArtesPref } from '@/lib/artes/prefs';
import { useSession } from '@/hooks/use-session';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { resolveSettings, type UserSettings } from '@/lib/validations/profile';
import type { MessageKey } from '@/lib/i18n/messages';
import { AlertCircle, RotateCcw } from 'lucide-react';

/** Chỉ hai tùy chọn này được lưu từ trang Cài đặt. Các khóa khác (bio, lĩnh vực, màu avatar) do trang Hồ sơ quản lý. */
type VideoDefaults = Pick<Required<UserSettings>, 'defaultRatio' | 'defaultResolution'>;
type Ratio = VideoDefaults['defaultRatio'];
type Resolution = VideoDefaults['defaultResolution'];

const RATIO_OPTIONS: Array<{ value: Ratio; labelKey: MessageKey; hintKey: MessageKey; glyph: string }> = [
  { value: '9:16', labelKey: 'settings.ratioPortrait', hintKey: 'settings.hintPortrait', glyph: 'h-5 w-3' },
  { value: '16:9', labelKey: 'settings.ratioLandscape', hintKey: 'settings.hintLandscape', glyph: 'h-3 w-5' },
  { value: '1:1', labelKey: 'settings.ratioSquare', hintKey: 'settings.hintSquare', glyph: 'h-4 w-4' },
];

const RESOLUTION_OPTIONS: Array<{ value: Resolution; label: string; hintKey: MessageKey }> = [
  { value: '720p', label: '720p', hintKey: 'settings.res720' },
  { value: '1080p', label: '1080p', hintKey: 'settings.res1080' },
];

const SECTIONS: Array<{ id: string; labelKey: MessageKey }> = [
  { id: 'mac-dinh', labelKey: 'settings.defaultsTitle' },
  { id: 'api', labelKey: 'apikeys.title' },
  { id: 'bao-mat', labelKey: 'settings.securityTitle' },
  { id: 'du-lieu', labelKey: 'settings.privacyTitle' },
  { id: 'artes', labelKey: 'settings.navArtes' },
];

function pickVideoDefaults(s: Required<UserSettings>): VideoDefaults {
  return { defaultRatio: s.defaultRatio, defaultResolution: s.defaultResolution };
}

export default function SettingsPage() {
  const t = useT();
  return (
    <AuthGate next="/settings" title={t('settings.authTitle')} description={t('settings.authDesc')}>
      <SettingsContent />
    </AuthGate>
  );
}

function SettingsContent() {
  const router = useRouter();
  const lp = useLocalizePath();
  const { user } = useSession();
  const t = useT();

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
          setLoadError(body?.error?.message ?? t('settings.loadFailed'));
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
        setLoadError(t('common.networkError'));
        setStatus('error');
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
        setNotice({ type: 'error', text: body?.error?.message ?? t('settings.saveFailed') });
        return;
      }
      const next = pickVideoDefaults(resolveSettings(body?.settings));
      setSaved(next);
      setDraft(next);
      setNotice({ type: 'success', text: t('settings.saved') });
    } catch {
      setNotice({ type: 'error', text: t('common.networkError') });
    } finally {
      setSaving(false);
    }
  }, [draft, dirty, saving, t]);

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

  // Artes: tùy chọn lưu trên trình duyệt, mặc định tắt.
  const [artesOn, setArtesOn] = useState(false);
  useEffect(() => {
    setArtesOn(readArtesPref());
    const onChange = (e: Event) => setArtesOn((e as CustomEvent<boolean>).detail === true);
    window.addEventListener(ARTES_PREF_EVENT, onChange);
    return () => window.removeEventListener(ARTES_PREF_EVENT, onChange);
  }, []);

  const signOutEverywhere = async () => {
    if (!window.confirm(t('settings.signOutConfirm'))) return;
    try {
      await createSupabaseBrowserClient().auth.signOut({ scope: 'global' });
    } finally {
      router.push(lp('/'));
      router.refresh();
    }
  };

  return (
    <div className="w-full px-4 pb-28 pt-8 animate-fade-up sm:px-6 lg:px-10 2xl:px-14">
      <header className="flex flex-col gap-3 border-b border-[#1E293B] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t('settings.title')}</h1>
          <p className="mt-1 text-sm text-[#94A3B8]">{t('settings.subtitle')}</p>
        </div>
        <Link href="/profile" className="btn-secondary btn-sm self-start sm:self-auto">
          {t('settings.viewProfile')}
        </Link>
      </header>

      <div className="grid gap-8 pt-2 lg:grid-cols-[200px_minmax(0,1fr)] xl:gap-12">
        <nav
          aria-label={t('settings.navLabel')}
          className="-mx-1 flex gap-1 overflow-x-auto px-1 lg:sticky lg:top-20 lg:mx-0 lg:flex-col lg:self-start lg:overflow-visible lg:px-0"
        >
          {SECTIONS.map(({ id, labelKey }) => (
            <a
              key={id}
              href={`#${id}`}
              className="shrink-0 rounded-lg px-3 py-2 text-sm text-[#94A3B8] transition-colors hover:bg-[#121B2E] hover:text-[#F8FAFC]"
            >
              {t(labelKey)}
            </a>
          ))}
        </nav>

        <div className="min-w-0 divide-y divide-[#1E293B]">
          {/* Mặc định khi tạo video */}
          <SettingsRow id="mac-dinh" title={t('settings.defaultsTitle')} desc={t('settings.defaultsDesc')}>
            {status === 'loading' && (
              <div className="space-y-3" aria-busy="true" aria-label={t('settings.loading')}>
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
                  <RotateCcw className="h-3.5 w-3.5" /> {t('settings.retry')}
                </button>
              </div>
            )}

            {status === 'ready' && draft && (
              <>
                <fieldset className="space-y-2">
                  <legend className="mb-2 text-xs font-medium text-[#CBD5E1]">{t('settings.ratio')}</legend>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {RATIO_OPTIONS.map((opt) => (
                      <ChoiceCard
                        key={opt.value}
                        name="defaultRatio"
                        value={opt.value}
                        checked={draft.defaultRatio === opt.value}
                        onSelect={() => updateDraft({ defaultRatio: opt.value })}
                        label={t(opt.labelKey)}
                        hint={t(opt.hintKey)}
                        glyph={<span className={`${opt.glyph} rounded-sm border-2 border-current`} />}
                      />
                    ))}
                  </div>
                </fieldset>

                <fieldset className="space-y-2">
                  <legend className="mb-2 text-xs font-medium text-[#CBD5E1]">{t('settings.resolution')}</legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {RESOLUTION_OPTIONS.map((opt) => (
                      <ChoiceCard
                        key={opt.value}
                        name="defaultResolution"
                        value={opt.value}
                        checked={draft.defaultResolution === opt.value}
                        onSelect={() => updateDraft({ defaultResolution: opt.value })}
                        label={opt.label}
                        hint={t(opt.hintKey)}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-[#64748B]">{t('settings.resNote')}</p>
                </fieldset>
              </>
            )}

            <InlineNotice notice={notice} />
          </SettingsRow>

          {/* API key */}
          <ApiKeysSection />

          {/* Bảo mật */}
          <SettingsRow id="bao-mat" title={t('settings.securityTitle')} desc={t('settings.securityDesc')}>
            <SettingsList>
              <SettingsItem
                label={t('settings.email')}
                desc={user?.email ?? '—'}
                action={<span className="text-[11px] text-[#475569]">{t('settings.emailLocked')}</span>}
              />
              <SettingsItem
                label={t('settings.signOutAll')}
                desc={t('settings.signOutAllDesc')}
                action={
                  <button type="button" onClick={signOutEverywhere} className="btn-danger btn-sm">
                    {t('settings.signOutAllBtn')}
                  </button>
                }
              />
            </SettingsList>
          </SettingsRow>

          {/* Trợ lý Artes */}
          <SettingsRow id="artes" title={t('settings.artesTitle')} desc={t('settings.artesDesc')}>
            <SettingsList>
              <SettingsItem
                label={t('settings.artesLabel')}
                desc={t('settings.artesItemDesc')}
                action={
                  <button
                    type="button"
                    role="switch"
                    aria-checked={artesOn}
                    onClick={() => {
                      const next = !artesOn;
                      setArtesOn(next);
                      writeArtesPref(next);
                    }}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full border transition-colors ${
                      artesOn ? 'bg-[#FF9F1C] border-[#FF9F1C]' : 'bg-[#0B1220] border-[#26324D]'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        artesOn ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                }
              />
            </SettingsList>
          </SettingsRow>

          {/* Dữ liệu & riêng tư */}
          <SettingsRow id="du-lieu" title={t('settings.privacyTitle')} desc={t('settings.privacyDesc')}>
            <SettingsList>
              <SettingsItem
                label={t('settings.dataRequest')}
                desc={t('settings.dataRequestDesc')}
                action={
                  <a
                    href={`mailto:hotro@sonnestra.io.vn?subject=${encodeURIComponent(t('settings.dataRequestSubject'))}&body=${encodeURIComponent(
                      `${t('settings.accountLabel')}: ${user?.email ?? ''}\n${t('settings.dataRequestBody')}\n`
                    )}`}
                    className="btn-secondary btn-sm"
                  >
                    {t('settings.dataRequestBtn')}
                  </a>
                }
              />
              <SettingsItem
                label={t('settings.cookie')}
                desc={t('settings.cookieDesc')}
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
                    {t('settings.cookieBtn')}
                  </button>
                }
              />
            </SettingsList>
          </SettingsRow>
        </div>
      </div>

      <div className="mt-8">
        <DangerZone />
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
