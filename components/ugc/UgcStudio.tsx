'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Search, Play, Sparkles, Loader2, CheckCircle2, AlertTriangle, RotateCcw } from 'lucide-react';
import { UGC_CATEGORIES, UGC_PROMPTS, buildUgcPrompt, type UgcCategory, type UgcPromptItem } from '@/config/ugc';
import { estimateUgcRun, ugcVideoCost } from '@/lib/ugc/billing';
import type { PresentedUgcVideo } from '@/lib/ugc/present';
import SceneDemo from './SceneDemo';
import VpsPanel, { type VpsStatus } from './VpsPanel';

export interface UgcStatus {
  role: 'admin' | 'customer';
  available: boolean;
  startFee: number;
  tokensPer5s: number;
}

type Tab = 'library' | 'scenes' | 'vps';
type Filter = 'all' | 'with' | 'without';

const POLL_MS = 5000;
const noopStatus = (_: VpsStatus) => {};
const MAX_POLLS = 120; // khoảng 10 phút

interface ApiResult<T> {
  ok: boolean;
  status: number;
  data: T;
}

async function call<T>(path: string, init?: RequestInit): Promise<ApiResult<T>> {
  const res = await fetch(path, {
    ...init,
    headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
    cache: 'no-store',
  });
  const data = (await res.json().catch(() => ({}))) as T;
  return { ok: res.ok, status: res.status, data };
}

interface ApiError {
  error?: { code?: string; message?: string };
}

export default function UgcStudio({ en, status }: { en: boolean; status: UgcStatus }) {
  const v = (vi: string, e: string) => (en ? e : vi);
  const isAdmin = status.role === 'admin';
  const [tab, setTab] = useState<Tab>('library');
  const [category, setCategory] = useState<UgcCategory | 'all'>('all');
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [videos, setVideos] = useState<PresentedUgcVideo[]>([]);
  const [sending, setSending] = useState<Record<string, true>>({});
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number; label: string } | null>(null);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const pollRef = useRef<number>(0);

  const refresh = useCallback(async () => {
    const r = await call<{ videos: PresentedUgcVideo[] }>('/api/ugc/videos');
    if (r.ok) setVideos(r.data.videos);
    return r.ok ? r.data.videos : null;
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Latest video per prompt (ưu tiên video đã sẵn sàng, sau đó video mới nhất)
  const byPrompt = useMemo(() => {
    const map = new Map<string, PresentedUgcVideo>();
    for (const vid of videos) {
      const cur = map.get(vid.promptId);
      if (!cur) {
        map.set(vid.promptId, vid);
      } else if (cur.status !== 'ready' && vid.status === 'ready') {
        map.set(vid.promptId, vid);
      }
    }
    return map;
  }, [videos]);

  // Đang có video chưa xong: tự làm mới cho đến khi xong
  const pendingCount = videos.filter((x) => x.status === 'charged' || x.status === 'dispatched').length;
  useEffect(() => {
    if (pendingCount === 0) return;
    const id = window.setInterval(() => {
      pollRef.current += 1;
      if (pollRef.current > MAX_POLLS) {
        window.clearInterval(id);
        return;
      }
      refresh();
    }, POLL_MS);
    return () => window.clearInterval(id);
  }, [pendingCount, refresh]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return UGC_PROMPTS.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (q && !p.title.toLowerCase().includes(q) && !p.scene.toLowerCase().includes(q)) return false;
      const has = byPrompt.get(p.id)?.status === 'ready';
      if (filter === 'with' && !has) return false;
      if (filter === 'without' && has) return false;
      return true;
    });
  }, [category, filter, query, byPrompt]);

  const catLabel = (id: UgcCategory) => {
    const c = UGC_CATEGORIES.find((x) => x.id === id);
    return c ? (en ? c.en : c.vi) : id;
  };

  const chosen: UgcPromptItem[] = UGC_PROMPTS.filter((p) => selected.has(p.id));
  const estimate = estimateUgcRun(chosen.map((p) => ({ durationSec: p.durationSec })));

  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  /** Bắt đầu một lượt: mở lượt (trừ 100 token nếu không phải demo), rồi bắt đầu từng video (trừ 20 token mỗi 5 giây). */
  const startRun = async (items: UgcPromptItem[], demo: boolean) => {
    if (busy || items.length === 0) return;
    if (!demo && !status.available) {
      setNotice({ kind: 'err', text: v('Dịch vụ tạo video đang bảo trì. Bạn có thể chạy thử demo.', 'Video service is under maintenance. You can try the demo.') });
      return;
    }
    setBusy(true);
    setNotice(null);
    setProgress({ done: 0, total: items.length, label: v('Đang mở lượt…', 'Opening run…') });
    setSending(Object.fromEntries(items.map((i) => [i.id, true as const])));

    const run = await call<{ runId: string } & ApiError>('/api/ugc/runs', {
      method: 'POST',
      body: JSON.stringify({ demo }),
    });
    if (!run.ok) {
      setBusy(false);
      setProgress(null);
      setSending({});
      setNotice({ kind: 'err', text: run.data.error?.message ?? v('Không mở được lượt.', 'Could not open the run.') });
      return;
    }

    const runId = (run.data as { runId: string }).runId;
    let done = 0;
    let stopped: string | null = null;
    for (const item of items) {
      setProgress({ done, total: items.length, label: v(`Đang bắt đầu: ${item.title}`, `Starting: ${item.title}`) });
      const r = await call<{ video?: PresentedUgcVideo } & ApiError>(`/api/ugc/runs/${runId}/videos`, {
        method: 'POST',
        body: JSON.stringify({
          promptId: item.id,
          title: item.title,
          prompt: buildUgcPrompt(item),
          durationSec: item.durationSec,
        }),
      });
      setSending((s) => {
        const n = { ...s };
        delete n[item.id];
        return n;
      });
      done++;
      if (r.status === 402) {
        stopped = v('Không đủ token. Đã dừng lượt; các video đã bắt đầu vẫn được giữ.', 'Not enough tokens. Run stopped; videos already started are kept.');
        break;
      }
      if (!r.ok) {
        stopped = r.data.error?.message ?? v('Một video không bắt đầu được. Token đã được hoàn.', 'A video did not start. Tokens were refunded.');
      }
    }
    setSending({});
    setBusy(false);
    setProgress(null);
    setSelected(new Set());
    await refresh();
    setNotice(
      stopped
        ? { kind: 'err', text: stopped }
        : {
            kind: 'ok',
            text: demo
              ? v(`Đã chạy demo ${items.length} video. Miễn phí, không trừ token.`, `Demo ran ${items.length} videos. Free, no tokens charged.`)
              : v(`Đã bắt đầu ${items.length} video. Video sẽ hiện ở đây khi xong.`, `Started ${items.length} videos. They will appear here when ready.`),
          }
    );
  };

  const tabs: { id: Tab; label: string; show: boolean }[] = [
    { id: 'library', label: v(`Thư viện (${UGC_PROMPTS.length} prompt)`, `Library (${UGC_PROMPTS.length} prompts)`), show: true },
    { id: 'scenes', label: v('Cảnh & chuyển cảnh', 'Scenes & transitions'), show: true },
    { id: 'vps', label: v('VPS (quản trị)', 'VPS (admin)'), show: isAdmin },
  ];

  return (
    <div className="space-y-6">
      <div role="tablist" className="flex flex-wrap gap-2 border-b border-[#1E293B] pb-3">
        {tabs.filter((t) => t.show).map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
              tab === t.id ? 'border-[#34D399] bg-[#34D399]/10 text-[#F8FAFC]' : 'border-[#26324D] text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {notice && (
        <p
          role="status"
          className={`rounded-xl border px-4 py-2 text-xs ${
            notice.kind === 'ok' ? 'border-[#34D399]/30 bg-[#34D399]/5 text-[#A7F3D0]' : 'border-[#F87171]/30 bg-[#F87171]/5 text-[#FCA5A5]'
          }`}
        >
          {notice.text}
        </p>
      )}

      {tab === 'library' && (
        <section className="space-y-5">
          {/* Thanh điều khiển lượt: luôn ở trên cùng */}
          <div className="sticky top-2 z-10 rounded-2xl border border-[#26324D] bg-[#111A2D]/95 p-4 backdrop-blur space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <span className="text-[#CBD5E1]">
                {chosen.length === 0
                  ? v('Chọn prompt để tạo video.', 'Select prompts to create videos.')
                  : v(
                      `${chosen.length} video · Mở lượt ${estimate.startFee} token + video ${estimate.total - estimate.startFee} token = ${estimate.total} token`,
                      `${chosen.length} videos · Run ${estimate.startFee} tokens + videos ${estimate.total - estimate.startFee} tokens = ${estimate.total} tokens`
                    )}
              </span>
              <span className="text-[11px] text-[#64748B]">
                {v(`Mở lượt ${status.startFee} token · ${status.tokensPer5s} token mỗi 5 giây video`, `Run ${status.startFee} tokens · ${status.tokensPer5s} tokens per 5s of video`)}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => startRun(chosen, false)}
                disabled={busy || chosen.length === 0 || !status.available}
                className="btn-primary btn-sm gap-2 disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {v(`Bắt đầu lượt (${estimate.total} token)`, `Start run (${estimate.total} tokens)`)}
              </button>
              <button
                type="button"
                onClick={() => startRun(chosen, true)}
                disabled={busy || chosen.length === 0}
                className="btn-ghost btn-sm gap-2 disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5" />
                {v('Chạy demo miễn phí', 'Run free demo')}
              </button>
              {selected.size > 0 && (
                <button type="button" onClick={() => setSelected(new Set())} className="btn-ghost btn-sm disabled:opacity-50" disabled={busy}>
                  {v('Bỏ chọn', 'Clear')}
                </button>
              )}
              {!status.available && (
                <span className="self-center text-xs text-[#FBBF24]">{v('Dịch vụ tạo video đang bảo trì.', 'Video service under maintenance.')}</span>
              )}
            </div>
            {progress && (
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  {progress.label} ({progress.done}/{progress.total})
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-[#0A0F1A]">
                  <div className="h-full bg-[#34D399] transition-all" style={{ width: `${(progress.done / progress.total) * 100}%` }} />
                </div>
              </div>
            )}
          </div>

          {/* Bộ lọc */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-[#64748B]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={v('Tìm prompt…', 'Search prompts…')}
                className="w-full rounded-xl border border-[#26324D] bg-[#0A0F1A] py-2 pl-9 pr-3 text-sm focus:border-[#34D399] focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['all', ...UGC_CATEGORIES.map((c) => c.id)] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={`rounded-full border px-3 py-1 text-xs ${category === c ? 'border-[#34D399] text-[#F8FAFC]' : 'border-[#26324D] text-[#94A3B8]'}`}
                >
                  {c === 'all' ? v('Tất cả', 'All') : catLabel(c)}
                </button>
              ))}
            </div>
            <div className="flex gap-1.5">
              {(['all', 'with', 'without'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`rounded-full border px-3 py-1 text-xs ${filter === f ? 'border-[#34D399] text-[#F8FAFC]' : 'border-[#26324D] text-[#94A3B8]'}`}
                >
                  {f === 'all' ? v('Tất cả', 'All') : f === 'with' ? v('Đã có video', 'Has video') : v('Chưa có video', 'No video')}
                </button>
              ))}
            </div>
          </div>

          {/* Thẻ prompt + video: prompt và video nằm cùng một thẻ */}
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((p) => {
              const vid = byPrompt.get(p.id);
              const on = selected.has(p.id);
              const isSending = !!sending[p.id];
              return (
                <li key={p.id} className={`flex flex-col overflow-hidden rounded-2xl border bg-[#0A0F1A] ${on ? 'border-[#34D399]/60' : 'border-[#26324D]'}`}>
                  <div className="relative aspect-[9/16] max-h-[300px] w-full bg-[#050A1A]">
                    {vid?.status === 'ready' && vid.playUrl ? (
                      <video key={vid.id} src={vid.playUrl} controls playsInline preload="metadata" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center text-xs text-[#64748B]">
                        {isSending || vid?.status === 'charged' || vid?.status === 'dispatched' ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin text-[#FBBF24]" />
                            <span>{v('Đang tạo video…', 'Generating video…')}</span>
                          </>
                        ) : vid?.status === 'failed' || vid?.status === 'refunded' ? (
                          <>
                            <AlertTriangle className="w-5 h-5 text-[#F87171]" />
                            <span>{vid.status === 'refunded' ? v('Lỗi, đã hoàn token', 'Failed, tokens refunded') : v('Lỗi', 'Failed')}</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-5 h-5" />
                            <span>{v('Chưa có video', 'No video yet')}</span>
                          </>
                        )}
                      </div>
                    )}
                    {vid?.isDemo && vid.status === 'ready' && (
                      <span className="absolute left-2 top-2 rounded-full bg-[#0B1220]/80 px-2 py-0.5 text-[10px] text-[#A7F3D0]">Demo</span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col gap-2 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{p.title}</p>
                        <p className="text-[10px] text-[#64748B]">
                          {catLabel(p.category)} · {p.durationSec}s · {ugcVideoCost(p.durationSec)} token
                        </p>
                      </div>
                      <label className="flex shrink-0 cursor-pointer items-center gap-1 text-[10px] text-[#94A3B8]">
                        <input type="checkbox" checked={on} onChange={() => toggle(p.id)} disabled={busy} />
                        {v('Chọn', 'Select')}
                      </label>
                    </div>
                    <p className="line-clamp-2 text-xs leading-relaxed text-[#94A3B8]">{p.scene}</p>
                    <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                      <StatusPill vid={vid} sending={isSending} en={en} />
                      <button
                        type="button"
                        onClick={() => startRun([p], false)}
                        disabled={busy || !status.available}
                        className="flex items-center gap-1 text-[11px] font-semibold text-[#34D399] disabled:text-[#475569]"
                      >
                        {vid?.status === 'ready' ? <RotateCcw className="w-3 h-3" /> : <Sparkles className="w-3 h-3" />}
                        {vid?.status === 'ready' ? v('Tạo lại', 'Regenerate') : v(`Tạo (${estimateUgcRun([{ durationSec: p.durationSec }]).total} token)`, `Create (${estimateUgcRun([{ durationSec: p.durationSec }]).total} tokens)`)}
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          {filtered.length === 0 && <p className="text-sm text-[#64748B]">{v('Không có prompt khớp bộ lọc.', 'No prompts match the filters.')}</p>}
          <p className="text-xs text-[#64748B]">
            {v(
              'Mở lượt trừ phí một lần. Mỗi video trừ token khi bắt đầu. Nếu VPS không nhận việc, token của video đó được hoàn lại.',
              'Opening a run is charged once. Each video is charged when it starts. If the VPS does not accept a video, its tokens are refunded.'
            )}
          </p>
        </section>
      )}

      {tab === 'scenes' && (
        <section className="rounded-2xl border border-[#26324D] bg-[#111A2D] p-5">
          <SceneDemo en={en} />
        </section>
      )}

      {tab === 'vps' && isAdmin && <VpsPanel en={en} onStatus={noopStatus} />}
    </div>
  );
}

function StatusPill({ vid, sending, en }: { vid?: PresentedUgcVideo; sending: boolean; en: boolean }) {
  const v = (vi: string, e: string) => (en ? e : vi);
  let text = v('Chưa tạo', 'Not created');
  let cls = 'text-[#64748B] bg-[#1E293B]';
  if (sending || vid?.status === 'charged' || vid?.status === 'dispatched') {
    text = v('Đang tạo', 'In progress');
    cls = 'text-[#FBBF24] bg-[#FBBF24]/10';
  } else if (vid?.status === 'ready') {
    text = v('Sẵn sàng', 'Ready');
    cls = 'text-[#34D399] bg-[#34D399]/10';
  } else if (vid?.status === 'failed' || vid?.status === 'refunded') {
    text = v('Lỗi', 'Failed');
    cls = 'text-[#F87171] bg-[#F87171]/10';
  }
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${cls}`}>
      {vid?.status === 'ready' && <CheckCircle2 className="w-3 h-3" />}
      {text}
    </span>
  );
}
