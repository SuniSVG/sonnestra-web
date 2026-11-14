'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, ChevronDown, Copy, TriangleAlert } from 'lucide-react';
import SettingsRow, { SettingsItem, SettingsList } from '@/components/settings/SettingsRow';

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

const ENDPOINTS: Array<{ method: string; path: string; note: string }> = [
  { method: 'GET', path: '/api/v1/me', note: 'Số dư token' },
  { method: 'GET', path: '/api/v1/tokens', note: 'Tổng hợp token' },
  { method: 'GET', path: '/api/v1/jobs', note: 'Danh sách tác vụ (limit, status)' },
  { method: 'POST', path: '/api/v1/jobs', note: 'Tạo tác vụ mới' },
  { method: 'GET', path: '/api/v1/jobs/{id}', note: 'Chi tiết tác vụ' },
  { method: 'GET', path: '/api/v1/jobs/{id}/download', note: 'Link tải file (302)' },
  { method: 'POST', path: '/api/v1/jobs/{id}/cancel', note: 'Hủy tác vụ đang xếp hàng' },
];

function formatTime(iso: string | null): string {
  if (!iso) return 'Chưa dùng';
  return new Date(iso).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });
}

export default function ApiKeysSection() {
  const [keys, setKeys] = useState<ApiKeyItem[]>([]);
  const [max, setMax] = useState(10);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [newKey, setNewKey] = useState<{ key: string; name: string } | null>(null);
  const [copied, setCopied] = useState<'key' | 'example' | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [origin, setOrigin] = useState('https://ten-mien-cua-ban.com');

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/keys', { cache: 'no-store' });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setNotice({ type: 'error', text: body?.error?.message ?? 'Không tải được danh sách API key.' });
        return;
      }
      setKeys(body?.keys ?? []);
      setMax(body?.max ?? 10);
    } catch {
      setNotice({ type: 'error', text: 'Lỗi kết nối. Vui lòng thử lại.' });
    } finally {
      setLoading(false);
    }
  }, []);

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
        body: JSON.stringify({ name: name.trim() || 'Khóa của tôi' }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setNotice({ type: 'error', text: body?.error?.message ?? 'Không tạo được API key.' });
        return;
      }
      setNewKey({ key: body.key, name: body.name });
      setName('');
      await load();
    } catch {
      setNotice({ type: 'error', text: 'Lỗi kết nối. Vui lòng thử lại.' });
    } finally {
      setCreating(false);
    }
  };

  const revoke = async (item: ApiKeyItem) => {
    if (!window.confirm(`Thu hồi khóa "${item.name}"? Mọi script đang dùng khóa này sẽ bị từ chối ngay.`)) return;
    setRevokingId(item.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/keys/${item.id}`, { method: 'DELETE' });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setNotice({ type: 'error', text: body?.error?.message ?? 'Không thu hồi được API key.' });
        return;
      }
      setNotice({ type: 'success', text: `Đã thu hồi khóa "${item.name}".` });
      await load();
    } catch {
      setNotice({ type: 'error', text: 'Lỗi kết nối. Vui lòng thử lại.' });
    } finally {
      setRevokingId(null);
    }
  };

  const copy = async (text: string, which: 'key' | 'example') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(which);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      setNotice({ type: 'error', text: 'Không sao chép được. Hãy chọn và sao chép thủ công.' });
    }
  };

  const atLimit = keys.length >= max;
  const exampleCurl = `curl ${origin}/api/v1/me \\\n  -H "Authorization: Bearer ${newKey?.key ?? '<KHÓA_CỦA_BẠN>'}"`;

  return (
    <SettingsRow
      id="api"
      title="API key"
      desc={`Dùng khóa để gọi API từ script hoặc ứng dụng khác. Tối đa ${max} khóa đang dùng.`}
    >
      {newKey && (
        <div className="space-y-3 rounded-xl border border-[#FBBF24]/30 bg-[#FBBF24]/[0.04] p-4">
          <div className="flex items-start gap-2 text-sm font-medium text-[#FBBF24]">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
            Sao chép khóa &ldquo;{newKey.name}&rdquo; ngay bây giờ. Khóa chỉ hiện một lần và không thể xem lại.
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <code className="min-w-0 flex-1 break-all rounded-lg border border-[#1E293B] bg-[#070C16] px-3 py-2 font-mono text-xs text-[#F8FAFC]">
              {newKey.key}
            </code>
            <button type="button" onClick={() => copy(newKey.key, 'key')} className="btn-primary btn-sm shrink-0">
              {copied === 'key' ? <CheckCircle2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied === 'key' ? 'Đã sao chép' : 'Sao chép khóa'}
            </button>
          </div>
          <button
            type="button"
            onClick={() => setNewKey(null)}
            className="text-xs text-[#94A3B8] underline underline-offset-2 hover:text-[#F8FAFC]"
          >
            Tôi đã lưu khóa, ẩn đi
          </button>
        </div>
      )}

      <form onSubmit={create} className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          placeholder="Tên khóa, ví dụ: Script đăng bài"
          aria-label="Tên API key"
          disabled={creating || atLimit}
          className="min-w-0 flex-1 rounded-lg border border-[#1E293B] bg-[#070C16] px-3 py-2 text-sm placeholder:text-[#475569] outline-none transition-colors focus:border-[#60A5FA] disabled:opacity-50"
        />
        <button type="submit" disabled={creating || atLimit} className="btn-primary btn-sm shrink-0">
          {creating ? 'Đang tạo...' : 'Tạo khóa mới'}
        </button>
      </form>
      {atLimit && (
        <p className="text-xs text-[#FBBF24]">Đã đạt giới hạn {max} khóa. Thu hồi bớt khóa cũ để tạo khóa mới.</p>
      )}

      <div role="status" aria-live="polite" className="min-h-[1.25rem]">
        {notice && (
          <span className={`inline-flex items-center gap-1.5 text-xs ${notice.type === 'success' ? 'text-[#34D399]' : 'text-[#F87171]'}`}>
            {notice.type === 'success' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
            {notice.text}
          </span>
        )}
      </div>

      {loading && <p className="text-xs text-[#64748B]">Đang tải danh sách...</p>}
      {!loading && keys.length === 0 && (
        <p className="rounded-xl border border-dashed border-[#1E293B] px-4 py-6 text-center text-sm text-[#64748B]">
          Chưa có API key nào.
        </p>
      )}
      {keys.length > 0 && (
        <SettingsList>
          {keys.map((item) => (
            <SettingsItem
              key={item.id}
              label={item.name}
              desc={`${item.key_prefix}...  ·  Tạo ${formatTime(item.created_at)}  ·  Dùng gần nhất ${formatTime(item.last_used_at)}`}
              action={
                <button
                  type="button"
                  onClick={() => revoke(item)}
                  disabled={revokingId === item.id}
                  className="btn-danger btn-sm"
                >
                  {revokingId === item.id ? 'Đang thu hồi...' : 'Thu hồi'}
                </button>
              }
            />
          ))}
        </SettingsList>
      )}

      <details className="group rounded-xl border border-[#1E293B]">
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium select-none">
          Cách dùng và danh sách endpoint
          <ChevronDown className="h-4 w-4 text-[#64748B] transition-transform group-open:rotate-180" />
        </summary>
        <div className="space-y-4 border-t border-[#1E293B] p-4">
          <div className="space-y-2">
            <p className="text-xs text-[#94A3B8]">Mọi yêu cầu gửi kèm header Authorization:</p>
            <div className="relative">
              <pre className="overflow-x-auto rounded-lg border border-[#1E293B] bg-[#070C16] p-3 pr-12 font-mono text-xs text-[#CBD5E1]">
                {exampleCurl}
              </pre>
              <button
                type="button"
                onClick={() => copy(exampleCurl, 'example')}
                aria-label="Sao chép ví dụ"
                className="absolute right-2 top-2 rounded-md p-1.5 text-[#94A3B8] hover:bg-[#1A2540] hover:text-[#F8FAFC]"
              >
                {copied === 'example' ? <CheckCircle2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <ul className="space-y-1.5 text-xs">
            {ENDPOINTS.map((ep) => (
              <li key={`${ep.method} ${ep.path}`} className="flex flex-wrap gap-x-2">
                <span className={`font-mono font-semibold ${ep.method === 'POST' ? 'text-[#FBBF24]' : 'text-[#34D399]'}`}>{ep.method}</span>
                <span className="break-all font-mono text-[#CBD5E1]">{ep.path}</span>
                <span className="text-[#64748B]">{ep.note}</span>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-[#64748B]">
            Không đưa khóa vào mã phía trình duyệt hoặc repo công khai. Nếu nghi bị lộ, thu hồi khóa ngay.
          </p>
        </div>
      </details>
    </SettingsRow>
  );
}
