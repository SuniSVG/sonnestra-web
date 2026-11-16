'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, ChevronDown, Copy, TriangleAlert } from 'lucide-react';
import SettingsRow, { SettingsItem, SettingsList } from '@/components/settings/SettingsRow';
import { useLocale, useT } from '@/components/i18n/LocaleProvider';
import type { MessageKey } from '@/lib/i18n/messages';

interface ApiKeyItem {
  id: string;
  name: string;
  key_prefix: string;
  created_at: string;
  last_used_at: string | null;
}

interface Notice {
  type: 'success' | 'error';
  text: string;
}

/** Toàn bộ endpoint của /api/v1, đúng với docs/API-V1.md. Thêm endpoint mới thì thêm vào đây. */
const ENDPOINTS: Array<{ method: string; path: string; noteKey: MessageKey }> = [
  { method: 'GET', path: '/api/v1/health', noteKey: 'apikeys.ep.health' },
  { method: 'GET', path: '/api/v1/me', noteKey: 'apikeys.ep.balance' },
  { method: 'GET', path: '/api/v1/tokens', noteKey: 'apikeys.ep.tokens' },
  { method: 'GET', path: '/api/v1/jobs', noteKey: 'apikeys.ep.jobsList' },
  { method: 'POST', path: '/api/v1/jobs', noteKey: 'apikeys.ep.jobsCreate' },
  { method: 'GET', path: '/api/v1/jobs/{id}', noteKey: 'apikeys.ep.jobDetail' },
  { method: 'GET', path: '/api/v1/jobs/{id}/download', noteKey: 'apikeys.ep.jobDownload' },
  { method: 'POST', path: '/api/v1/jobs/{id}/cancel', noteKey: 'apikeys.ep.jobCancel' },
  { method: 'POST', path: '/api/v1/uploads/reference', noteKey: 'apikeys.ep.upload' },
  { method: 'GET', path: '/api/v1/prompts', noteKey: 'apikeys.ep.prompts' },
  { method: 'GET', path: '/api/v1/script-prompts', noteKey: 'apikeys.ep.scriptPrompts' },
];

export default function ApiKeysSection() {
  const t = useT();
  const locale = useLocale();
  const [keys, setKeys] = useState<ApiKeyItem[]>([]);
  const [max, setMax] = useState(10);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [newKey, setNewKey] = useState<{ key: string; name: string } | null>(null);
  const [copied, setCopied] = useState<'key' | 'example' | 'flow' | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [origin, setOrigin] = useState('https://ten-mien-cua-ban.com');

  const formatTime = (iso: string | null): string => {
    if (!iso) return t('apikeys.neverUsed');
    return new Date(iso).toLocaleString(locale === 'en' ? 'en-US' : 'vi-VN', { dateStyle: 'short', timeStyle: 'short' });
  };

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/keys', { cache: 'no-store' });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setNotice({ type: 'error', text: body?.error?.message ?? t('apikeys.errLoad') });
        return;
      }
      setKeys(body?.keys ?? []);
      setMax(body?.max ?? 10);
    } catch {
      setNotice({ type: 'error', text: t('common.networkError') });
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const create = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setCreating(true);
    setNotice(null);
    try {
      const res = await fetch('/api/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim() || t('apikeys.defaultName') }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setNotice({ type: 'error', text: body?.error?.message ?? t('apikeys.errCreate') });
        return;
      }
      setNewKey({ key: body.key, name: body.name });
      setName('');
      await load();
    } catch {
      setNotice({ type: 'error', text: t('common.networkError') });
    } finally {
      setCreating(false);
    }
  };

  const revoke = async (item: ApiKeyItem) => {
    if (!window.confirm(t('apikeys.revokeConfirm', { name: item.name }))) return;
    setRevokingId(item.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/keys/${item.id}`, { method: 'DELETE' });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setNotice({ type: 'error', text: body?.error?.message ?? t('apikeys.errRevoke') });
        return;
      }
      setNotice({ type: 'success', text: t('apikeys.revoked', { name: item.name }) });
      await load();
    } catch {
      setNotice({ type: 'error', text: t('common.networkError') });
    } finally {
      setRevokingId(null);
    }
  };

  const copy = async (text: string, which: 'key' | 'example' | 'flow') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(which);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      setNotice({ type: 'error', text: t('apikeys.errCopy') });
    }
  };

  const atLimit = keys.length >= max;
  const keyText = newKey?.key ?? '<KHÓA_CỦA_BẠN>';
  const exampleCurl = `curl ${origin}/api/v1/me \\\n  -H "Authorization: Bearer ${keyText}"`;
  const flowExample = [
    `KEY="${keyText}"`,
    `BASE="${origin}"`,
    '',
    '# 1. Tạo video (lưu lại job.id trong phản hồi)',
    'curl -s -X POST "$BASE/api/v1/jobs" \\',
    '  -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" \\',
    '  -d \'{"kind":"video","prompt":"Một chú mèo đi dạo trong vườn hoa","duration":"5s","aspectRatio":"9:16"}\'',
    '',
    '# 2. Hỏi trạng thái mỗi 5-10 giây cho tới khi status là "done"',
    'curl -s "$BASE/api/v1/jobs/<JOB_ID>" -H "Authorization: Bearer $KEY"',
    '',
    '# 3a. Lấy link tải dạng JSON (url, expires_at, filename)',
    'curl -s "$BASE/api/v1/jobs/<JOB_ID>/download?format=json" -H "Authorization: Bearer $KEY"',
    '',
    '# 3b. Hoặc tải thẳng về máy (ảnh dùng cùng endpoint)',
    'curl -L "$BASE/api/v1/jobs/<JOB_ID>/download" -H "Authorization: Bearer $KEY" -o video.mp4',
  ].join('\n');

  return (
    <SettingsRow id="api" title={t('apikeys.title')} desc={t('apikeys.desc', { max })}>
      {newKey && (
        <div className="space-y-3 rounded-xl border border-[#FBBF24]/30 bg-[#FBBF24]/[0.04] p-4">
          <div className="flex items-start gap-2 text-sm font-medium text-[#FBBF24]">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
            {t('apikeys.shownOnce', { name: newKey.name })}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <code className="min-w-0 flex-1 break-all rounded-lg border border-[#1E293B] bg-[#070C16] px-3 py-2 font-mono text-xs text-[#F8FAFC]">
              {newKey.key}
            </code>
            <button type="button" onClick={() => copy(newKey.key, 'key')} className="btn-primary btn-sm shrink-0">
              {copied === 'key' ? <CheckCircle2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied === 'key' ? t('apikeys.copied') : t('apikeys.copyKey')}
            </button>
          </div>
          <button
            type="button"
            onClick={() => setNewKey(null)}
            className="text-xs text-[#94A3B8] underline underline-offset-2 hover:text-[#F8FAFC]"
          >
            {t('apikeys.hide')}
          </button>
        </div>
      )}

      <form onSubmit={create} className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          placeholder={t('apikeys.namePlaceholder')}
          aria-label={t('apikeys.nameLabel')}
          disabled={creating || atLimit}
          className="min-w-0 flex-1 rounded-lg border border-[#1E293B] bg-[#070C16] px-3 py-2 text-sm placeholder:text-[#475569] outline-none transition-colors focus:border-[#60A5FA] disabled:opacity-50"
        />
        <button type="submit" disabled={creating || atLimit} className="btn-primary btn-sm shrink-0">
          {creating ? t('apikeys.creating') : t('apikeys.create')}
        </button>
      </form>
      {atLimit && <p className="text-xs text-[#FBBF24]">{t('apikeys.limit', { max })}</p>}

      <div role="status" aria-live="polite" className="min-h-[1.25rem]">
        {notice && (
          <span className={`inline-flex items-center gap-1.5 text-xs ${notice.type === 'success' ? 'text-[#34D399]' : 'text-[#F87171]'}`}>
            {notice.type === 'success' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
            {notice.text}
          </span>
        )}
      </div>

      {loading && <p className="text-xs text-[#64748B]">{t('apikeys.loading')}</p>}
      {!loading && keys.length === 0 && (
        <p className="rounded-xl border border-dashed border-[#1E293B] px-4 py-6 text-center text-sm text-[#64748B]">
          {t('apikeys.empty')}
        </p>
      )}
      {keys.length > 0 && (
        <SettingsList>
          {keys.map((item) => (
            <SettingsItem
              key={item.id}
              label={item.name}
              desc={`${item.key_prefix}...  ·  ${t('apikeys.created')} ${formatTime(item.created_at)}  ·  ${t('apikeys.lastUsed')} ${formatTime(item.last_used_at)}`}
              action={
                <button type="button" onClick={() => revoke(item)} disabled={revokingId === item.id} className="btn-danger btn-sm">
                  {revokingId === item.id ? t('apikeys.revoking') : t('apikeys.revoke')}
                </button>
              }
            />
          ))}
        </SettingsList>
      )}

      <details className="group rounded-xl border border-[#1E293B]">
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium select-none">
          {t('apikeys.usage')}
          <ChevronDown className="h-4 w-4 text-[#64748B] transition-transform group-open:rotate-180" />
        </summary>
        <div className="space-y-4 border-t border-[#1E293B] p-4">
          <div className="space-y-2">
            <p className="text-xs text-[#94A3B8]">{t('apikeys.authHeader')}</p>
            <div className="relative">
              <pre className="overflow-x-auto rounded-lg border border-[#1E293B] bg-[#070C16] p-3 pr-12 font-mono text-xs text-[#CBD5E1]">
                {exampleCurl}
              </pre>
              <button
                type="button"
                onClick={() => copy(exampleCurl, 'example')}
                aria-label={t('apikeys.copyExample')}
                className="absolute right-2 top-2 rounded-md p-1.5 text-[#94A3B8] hover:bg-[#1A2540] hover:text-[#F8FAFC]"
              >
                {copied === 'example' ? <CheckCircle2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-xs text-[#94A3B8]">
              {t('apikeys.baseUrl')} <code className="break-all font-mono text-[#CBD5E1]">{origin}</code>
            </p>
            <p className="text-xs font-medium text-[#CBD5E1]">{t('apikeys.flowTitle')}</p>
            <div className="relative">
              <pre className="overflow-x-auto rounded-lg border border-[#1E293B] bg-[#070C16] p-3 pr-12 font-mono text-xs text-[#CBD5E1]">
                {flowExample}
              </pre>
              <button
                type="button"
                onClick={() => copy(flowExample, 'flow')}
                aria-label={t('apikeys.copyFlow')}
                className="absolute right-2 top-2 rounded-md p-1.5 text-[#94A3B8] hover:bg-[#1A2540] hover:text-[#F8FAFC]"
              >
                {copied === 'flow' ? <CheckCircle2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
            <p className="text-[11px] text-[#64748B]">{t('apikeys.flowNote')}</p>
          </div>
          <ul className="space-y-1.5 text-xs">
            {ENDPOINTS.map((ep) => (
              <li key={`${ep.method} ${ep.path}`} className="flex flex-wrap gap-x-2">
                <span className={`font-mono font-semibold ${ep.method === 'POST' ? 'text-[#FBBF24]' : 'text-[#34D399]'}`}>{ep.method}</span>
                <span className="break-all font-mono text-[#CBD5E1]">{ep.path}</span>
                <span className="text-[#64748B]">{t(ep.noteKey)}</span>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-[#64748B]">{t('apikeys.keepSecret')}</p>
        </div>
      </details>
    </SettingsRow>
  );
}
