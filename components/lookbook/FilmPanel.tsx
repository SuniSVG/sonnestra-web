'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Clapperboard, Loader2 } from 'lucide-react';

type FilmStatus = 'queued' | 'running' | 'done' | 'failed';

interface FilmVideo {
  nodeId: string | null;
  outfit: string | null;
  durationSec: number | null;
  url: string;
}

interface FilmState {
  status: FilmStatus | null;
  error: string | null;
  videos: FilmVideo[];
}

const POLL_MS = 6000;

const STATUS_TEXT: Record<FilmStatus, string> = {
  queued: 'Đã gửi yêu cầu, đang chờ dựng phim',
  running: 'Đang dựng phim',
  done: 'Phim đã xong',
  failed: 'Dựng phim thất bại',
};

/**
 * Nút dựng phim từ lookbook (n8n) và danh sách clip đã xong.
 * Đọc trạng thái từ GET /api/lookbooks/:id, tự làm mới khi đang chạy.
 */
export default function FilmPanel({ jobId, hasVideoNode }: { jobId: string; hasVideoNode: boolean }) {
  const [film, setFilm] = useState<FilmState | null>(null);
  const [busy, setBusy] = useState(false);
  const [cost, setCost] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/lookbooks/${jobId}`, { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as { film?: FilmState | null; filmCost?: number };
      setFilm(data.film ?? null);
      setCost(typeof data.filmCost === 'number' ? data.filmCost : null);
    } catch {
      // mạng chập chờn: giữ trạng thái đang hiện
    }
  }, [jobId]);

  useEffect(() => {
    load();
  }, [load]);

  const active = film?.status === 'queued' || film?.status === 'running';
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(load, POLL_MS);
    return () => window.clearInterval(timer);
  }, [active, load]);

  async function startFilm() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/lookbooks/${jobId}/film`, { method: 'POST' });
      const data = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!res.ok) {
        setMessage(data?.error?.message ?? 'Không gửi được yêu cầu dựng phim.');
        return;
      }
      await load();
    } catch {
      setMessage('Mất kết nối khi gửi yêu cầu. Vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  }

  if (!hasVideoNode) return null;

  const status = film?.status ?? null;
  const canStart = !active && status !== 'done';

  return (
    <div className="rounded-xl border border-[#26324D] bg-[#0F1727] p-3 space-y-2.5">
      <div className="flex items-center gap-2 text-xs font-semibold text-[#F8FAFC]">
        <Clapperboard className="w-3.5 h-3.5 text-[#F87171]" />
        Dựng phim
      </div>

      {status && <p className="text-[11px] text-[#94A3B8]">{STATUS_TEXT[status]}</p>}
      {status === 'failed' && film?.error && <p className="text-[11px] text-[#F87171]">{film.error}</p>}
      {message && <p className="text-[11px] text-[#F87171]">{message}</p>}

      {film?.videos && film.videos.length > 0 && (
        <div className="grid grid-cols-1 gap-2">
          {film.videos.map((v) => (
            <video key={v.url} src={v.url} controls playsInline preload="metadata" className="w-full rounded-lg bg-black" />
          ))}
        </div>
      )}

      {canStart && (
        <button
          type="button"
          onClick={startFilm}
          disabled={busy}
          className="btn-primary btn-sm w-full justify-center gap-2 disabled:opacity-50"
        >
          {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Clapperboard className="w-3.5 h-3.5" />}
          {status === 'failed' ? 'Thử dựng lại' : 'Dựng phim từ lookbook'}{cost !== null ? ` · ${cost} token` : ''}
        </button>
      )}
    </div>
  );
}
