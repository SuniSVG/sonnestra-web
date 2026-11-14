'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Copy, KeyRound, Trash2, TriangleAlert } from 'lucide-react';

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
  { method: 'GET', path: '/api/v1/me', note: 'Số dư credit' },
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
    <section className="glass rounded-3xl p-6 sm:p-8 space-y-6">
      <header className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#60A5FA]/10 text-[#60A5FA] flex items-center justify-center shrink-0">
          <KeyRound className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold">API key</h2>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Dùng khóa để gọi API từ script hoặc ứng dụng khác. Tối đa {max} khóa đang dùng.
          </p>
        </div>
      </header>

      {newKey && (
        <div className="rounded-2xl border border-[#FBBF24]/40 bg-[#FBBF24]/5 p-4 space-y-3">
          <div className="flex items-start gap-2 text-sm text-[#FBBF24] font-semibold">
            <TriangleAlert className="w-4 h-4 shrink-0 mt-0.5" />
            Sao chép khóa &ldquo;{newKey.name}&rdquo; ngay bây giờ. Khóa chỉ hiện một lần và không thể xem lại.
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <code className="flex-1 min-w-0 break-all rounded-xl bg-[#0B1220] border border-[#26324D] px-3 py-2 text-xs font-mono text-[#F8FAFC]">
              {newKey.key}
            </code>
            <button type="button" onClick={() => copy(newKey.key, 'key')} className="btn-primary btn-sm shrink-0">
              {copied === 'key' ? <CheckCircle2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied === 'key' ? 'Đã sao chép' : 'Sao chép khóa'}
            </button>
          </div>
          <button type="button" onClick={() => setNewKey(null)} className="text-xs text-[#94A3B8] hover:text-[#F8FAFC] underline underline-offset-2">
            Tôi đã lưu khóa, ẩn đi
          </button>
        </div>
      )}

      <form onSubmit={create} className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          placeholder="Tên khóa, ví dụ: Script đăng bài"
          aria-label="Tên API key"
          disabled={creating || atLimit}
          className="flex-1 rounded-xl border border-[#26324D] bg-[#0B1220]/50 px-3 py-2 text-sm placeholder:text-[#64748B] focus:outline-none focus:border-[#60A5FA]"
        />
        <button type="submit" disabled={creating || atLimit} className="btn-primary btn-sm shrink-0">
          {creating ? 'Đang tạo...' : 'Tạo khóa mới'}
        </button>
      </form>
      {atLimit && (
        <p className="text-xs text-[#FBBF24]">Đã đạt giới hạn {max} khóa. Thu hồi bớt khóa cũ để tạo khóa mới.</p>
      )}

      <div aria-live="polite" className="min-h-[1.25rem]">
        {notice && (
          <span className={`inline-flex items-center gap-1.5 text-xs ${notice.type === 'success' ? 'text-[#34D399]' : 'text-[#F87171]'}`}>
            {notice.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            {notice.text}
          </span>
        )}
      </div>

      <div className="space-y-2">
        {loading && <p className="text-xs text-[#64748B]">Đang tải danh sách...</p>}
        {!loading && keys.length === 0 && (
          <p className="text-sm text-[#94A3B8] rounded-2xl border border-dashed border-[#26324D] p-4 text-center">
            Chưa có API key nào.
          </p>
        )}
        {keys.map((item) => (
          <div key={item.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-[#26324D] bg-[#0B1220]/50 p-4">
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">{item.name}</div>
              <div className="text-xs text-[#94A3B8] mt-0.5 font-mono">{item.key_prefix}...</div>
              <div className="text-[11px] text-[#64748B] mt-1">
                Tạo: {formatTime(item.created_at)} · Dùng gần nhất: {formatTime(item.last_used_at)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => revoke(item)}
              disabled={revokingId === item.id}
              className="btn-danger btn-sm shrink-0"
            >
              <Trash2 className="w-4 h-4" />
              {revokingId === item.id ? 'Đang thu hồi...' : 'Thu hồi'}
            </button>
          </div>
        ))}
      </div>

      <details className="rounded-2xl border border-[#26324D] bg-[#0B1220]/50 p-4 group">
        <summary className="cursor-pointer text-sm font-semibold select-none">Cách dùng và danh sách endpoint</summary>
        <div className="mt-4 space-y-4">
          <div className="space-y-2">
            <p className="text-xs text-[#94A3B8]">Mọi yêu cầu gửi kèm header Authorization:</p>
            <div className="relative">
              <pre className="overflow-x-auto rounded-xl bg-[#0B1220] border border-[#26324D] p-3 pr-12 text-xs font-mono text-[#CBD5E1]">{exampleCurl}</pre>
              <button
                type="button"
                onClick={() => copy(exampleCurl, 'example')}
                aria-label="Sao chép ví dụ"
                className="absolute top-2 right-2 p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1A2540]"
              >
                {copied === 'example' ? <CheckCircle2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <ul className="space-y-1.5 text-xs">
            {ENDPOINTS.map((ep) => (
              <li key={`${ep.method} ${ep.path}`} className="flex flex-wrap gap-x-2">
                <span className={`font-mono font-semibold ${ep.method === 'POST' ? 'text-[#FBBF24]' : 'text-[#34D399]'}`}>{ep.method}</span>
                <span className="font-mono text-[#CBD5E1] break-all">{ep.path}</span>
                <span className="text-[#64748B]">{ep.note}</span>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-[#64748B]">
            Không đưa khóa vào mã phía trình duyệt hoặc repo công khai. Nếu nghi bị lộ, thu hồi khóa ngay.
          </p>
        </div>
      </details>
    </section>
  );
}
