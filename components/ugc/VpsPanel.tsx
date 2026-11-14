'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Server, RefreshCw, CheckCircle2, XCircle } from 'lucide-react';

export type VpsStatus = 'unknown' | 'checking' | 'online' | 'offline';

const ERROR_TEXT: Record<string, [string, string]> = {
  VPS_NOT_CONFIGURED: ['Chưa cấu hình VPS (UGC_VPS_URL, UGC_VPS_SECRET).', 'VPS is not configured (UGC_VPS_URL, UGC_VPS_SECRET).'],
  VPS_BAD_SECRET: ['VPS từ chối khóa. Kiểm tra UGC_VPS_SECRET hai bên có giống nhau.', 'VPS rejected the key. Check UGC_VPS_SECRET matches on both sides.'],
  VPS_TIMEOUT: ['VPS không phản hồi kịp.', 'VPS did not respond in time.'],
  VPS_UNREACHABLE: ['Không kết nối được VPS.', 'Cannot reach the VPS.'],
  FORBIDDEN: ['Chỉ quản trị viên được điều khiển VPS.', 'Only admins can control the VPS.'],
};

/** Panel kết nối VPS: kiểm tra trạng thái, hiển thị lỗi cụ thể. Chỉ đọc trạng thái, không lưu khóa. */
export default function VpsPanel({ en, onStatus }: { en: boolean; onStatus: (s: VpsStatus) => void }) {
  const v = (vi: string, e: string) => (en ? e : vi);
  const [status, setStatus] = useState<VpsStatus>('unknown');
  const [latency, setLatency] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);

  const check = useCallback(async () => {
    setStatus('checking');
    onStatus('checking');
    try {
      const res = await fetch('/api/ugc/vps/health', { cache: 'no-store' });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; latencyMs?: number; error?: string };
      if (res.status === 403) {
        setStatus('offline'); onStatus('offline'); setError('FORBIDDEN');
      } else if (res.ok && data.ok) {
        setStatus('online'); onStatus('online'); setLatency(data.latencyMs ?? null); setError(null);
      } else {
        setStatus('offline'); onStatus('offline'); setError(data.error || 'VPS_UNREACHABLE');
      }
    } catch {
      setStatus('offline'); onStatus('offline'); setError('VPS_UNREACHABLE');
    }
    setCheckedAt(new Date().toLocaleTimeString(en ? 'en-GB' : 'vi-VN'));
  }, [en, onStatus]);

  useEffect(() => {
    check();
  }, [check]);

  const msg = error ? ERROR_TEXT[error] ?? [error, error] : null;

  return (
    <section className="rounded-2xl border border-[#26324D] bg-[#111A2D] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Server className="w-4 h-4 text-[#34D399]" />
          <h2 className="text-sm font-semibold">{v('Kết nối VPS', 'VPS connection')}</h2>
        </div>
        <button type="button" onClick={check} disabled={status === 'checking'} className="btn-ghost btn-sm gap-1.5">
          <RefreshCw className={`w-3.5 h-3.5 ${status === 'checking' ? 'animate-spin' : ''}`} />
          {v('Kiểm tra lại', 'Check again')}
        </button>
      </div>

      <div className="flex items-center gap-2 text-sm">
        {status === 'online' && <CheckCircle2 className="w-4 h-4 text-[#34D399]" />}
        {status === 'offline' && <XCircle className="w-4 h-4 text-[#F87171]" />}
        <span className={status === 'online' ? 'text-[#A7F3D0]' : status === 'offline' ? 'text-[#FCA5A5]' : 'text-[#94A3B8]'}>
          {status === 'online' && v(`Đã kết nối${latency !== null ? ` · ${latency} ms` : ''}`, `Connected${latency !== null ? ` · ${latency} ms` : ''}`)}
          {status === 'offline' && v('Chưa kết nối', 'Not connected')}
          {status === 'checking' && v('Đang kiểm tra…', 'Checking…')}
          {status === 'unknown' && v('Chưa kiểm tra', 'Not checked')}
        </span>
      </div>

      {msg && <p className="text-xs text-[#FCA5A5]">{en ? msg[1] : msg[0]}</p>}
      {checkedAt && <p className="text-xs text-[#64748B]">{v('Lần kiểm tra cuối', 'Last check')}: {checkedAt}</p>}
    </section>
  );
}
