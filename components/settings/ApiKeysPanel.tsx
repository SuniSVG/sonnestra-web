'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Copy, KeyRound, Trash2, Check, Plus, ExternalLink } from 'lucide-react';

interface ApiKeyItem {
  id: string;
  name: string;
  key_prefix: string;
  created_at: string;
  last_used_at: string | null;
}

const NAME_MAX = 60;

function formatDate(iso: string | null): string {
  if (!iso) return 'Chưa dùng';
  return new Date(iso).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });
}

/**
 * Quản lý API key cho API riêng (/api/v1). Khóa gốc chỉ hiện một lần ngay sau khi tạo.
 */
export default function ApiKeysPanel() {
  const [keys, setKeys] = useState<ApiKeyItem[]>([]);
  const [max, setMax] = useState(10);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [newKey, setNewKey] = useState<string | null>(null);
  const [copied, setCopied] = useState<'key' | 'curl' | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/keys', { cache: 'no-store' });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setNotice({ type: 'error', text: body?.error?.message ?? 'Không tải được danh sách API key.' });
        return;
      }
      setKeys(body.keys ?? []);
      setMax(body.max ?? 10);
    } catch {
      setNotice({ type: 'error', text: 'Lỗi kết nối. Vui lòng thử lại.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const create = async () => {
    setCreating(true);
    setNotice(null);
    setNewKey(null);
    try {
      const res = await fetch('/api/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim() || 'Mặc định' }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setNotice({ type: 'error', text: body?.error?.message ?? 'Không tạo được API key.' });
        return;
      }
      setNewKey(body.key);
      setName('');
      setNotice({ type: 'success', text: 'Đã tạo API key. Sao chép và lưu lại ngay, khóa sẽ không hiện lại.' });
      await load();
    } catch {
      setNotice({ type: 'error', text: 'Lỗi kết nối. Vui lòng thử lại.' });
    } finally {
      setCreating(false);
    }
  };

  const revoke = async (item: ApiKeyItem) => {
    if (!window.confirm(`Thu hồi khóa "${item.name}"? Mọi ứng dụng đang dùng khóa này sẽ bị từ chối ngay.`)) return;
    setRevokingId(item.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/keys/${item.id}`, { method: 'DELETE' });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setNotice({ type: 'error', text: body?.error?.message ?? 'Không thu hồi được API key.' });
        return;
      }
      setKeys((prev) => prev.filter((k) => k.id !== item.id));
      setNotice({ type: 'success', text: 'Đã thu hồi API key.' });
    } catch {
      setNotice({ type: 'error', text: 'Lỗi kết nối. Vui lòng thử lại.' });
    } finally {
      setRevokingId(null);
    }
  };

  const copy = async (text: string, which: 'key' | 'curl') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(which);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      setNotice({ type: 'error', text: 'Không sao chép được. Hãy chọn và sao chép thủ công.' });
    }
  };

  const curlExample = newKey
    ? `curl -H "Authorization: Bearer ${newKey}" ${origin}/api/v1/me`
    : `curl -H "Authorization: Bearer snk_..." ${origin}/api/v1/me`;

  const atLimit = keys.length >= max;

  return (
    <section className="glass rounded-3xl p-6 sm:p-8 space-y-5">
      <header className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#60A5FA]/10 text-[#60A5FA] flex items-center justify-center shrink-0">
          <KeyRound className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <h2 className="text-lg font-bold">API</h2>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Tạo khóa để gọi SONNESTRA từ script hoặc ứng dụng của bạn. Mỗi tài khoản tối đa {max} khóa đang dùng.
          </p>
        </div>
      </header>

      {notice && (
        <div
          role="status"
          className={`rounded-2xl border p-3 text-sm ${
            notice.type === 'success'
              ? 'border-[#34D399]/30 bg-[#34D399]/10 text-[#A7F3D0]'
              : 'border-[#F87171]/30 bg-[#F87171]/10 text-[#FECACA]'
          }`}
        >
          {notice.text}
        </div>
      )}

      {newKey && (
        <div className="rounded-2xl border border-[#FF9F1C]/40 bg-[#FF9F1C]/5 p-4 space-y-3">
          <div className="text-xs font-semibold text-[#FF9F1C] uppercase tracking-wider">API key mới (chỉ hiện một lần)</div>
          <div className="flex flex-col sm:flex-row gap-2">
            <code className="flex-1 min-w-0 break-all rounded-xl bg-[#0B1220] border border-[#26324D] px-3 py-2 text-sm font-mono">
              {newKey}
            </code>
            <button type="button" onClick={() => copy(newKey, 'key')} className="btn-secondary btn-sm shrink-0">
              {copied === 'key' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied === 'key' ? 'Đã chép' : 'Sao chép'}
            </button>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <code className="flex-1 min-w-0 break-all rounded-xl bg-[#0B1220] border border-[#26324D] px-3 py-2 text-xs font-mono text-[#CBD5E1]">
              {curlExample}
            </code>
            <button type="button" onClick={() => copy(curlExample, 'curl')} className="btn-secondary btn-sm shrink-0">
              {copied === 'curl' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied === 'curl' ? 'Đã chép' : 'Chép lệnh'}
            </button>
          </div>
          <button type="button" onClick={() => setNewKey(null)} className="text-xs text-[#94A3B8] underline">
            Tôi đã lưu khóa, ẩn đi
          </button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={name}
          maxLength={NAME_MAX}
          onChange={(e) => setName(e.target.value)}
          placeholder="Tên khóa, ví dụ: Script đăng video"
          disabled={atLimit || creating}
          aria-label="Tên API key"
          className="flex-1 min-w-0 rounded-xl border border-[#26324D] bg-[#0B1220] px-3 py-2 text-sm placeholder:text-[#64748B] focus:outline-none focus:border-[#FF9F1C]"
        />
        <button
          type="button"
          onClick={create}
          disabled={atLimit || creating}
          className="btn-primary btn-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          {creating ? 'Đang tạo...' : 'Tạo API key'}
        </button>
      </div>
      {atLimit && (
        <p className="text-xs text-[#FBBF24]">Đã đạt {max} khóa. Thu hồi bớt khóa cũ để tạo khóa mới.</p>
      )}

      <div className="space-y-2">
        {loading && <p className="text-sm text-[#94A3B8]">Đang tải...</p>}
        {!loading && keys.length === 0 && (
          <p className="text-sm text-[#94A3B8]">Chưa có API key nào.</p>
        )}
        {keys.map((k) => (
          <div
            key={k.id}
            className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-[#26324D] bg-[#0B1220]/50 p-4"
          >
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">{k.name}</div>
              <div className="text-xs text-[#94A3B8] mt-0.5 font-mono">{k.key_prefix}…</div>
              <div className="text-[11px] text-[#64748B] mt-0.5">
                Tạo {formatDate(k.created_at)} · Dùng lần cuối {formatDate(k.last_used_at)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => revoke(k)}
              disabled={revokingId === k.id}
              className="btn-danger btn-sm shrink-0"
            >
              <Trash2 className="w-4 h-4" />
              {revokingId === k.id ? 'Đang thu hồi...' : 'Thu hồi'}
            </button>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-[#26324D] bg-[#0B1220]/50 p-4 text-xs text-[#94A3B8] space-y-2">
        <p>
          Gửi khóa trong header <code className="text-[#CBD5E1]">Authorization: Bearer snk_...</code>. Không đưa khóa vào
          trình duyệt hoặc mã phía client.
        </p>
        <a
          href="/api/v1/openapi.json"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[#60A5FA] hover:underline"
        >
          Xem đặc tả API (OpenAPI) <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </section>
  );
}
