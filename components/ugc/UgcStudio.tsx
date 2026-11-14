'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Send, Trash2, X, Film, Layers, ListOrdered, Check } from 'lucide-react';
import {
  UGC_CATEGORIES,
  UGC_PROMPTS,
  UGC_DURATIONS,
  UGC_QUEUE_LIMIT,
  UGC_JOB_TIMEOUT_MS,
  buildUgcPrompt,
  UGC_STYLE_SUFFIX,
  type UgcCategory,
  type UgcDuration,
  type UgcPromptItem,
} from '@/config/ugc';
import { createUgcQueue, type UgcJob, type UgcJobStatus, type UgcQueue } from '@/lib/ugc/queue';
import SceneDemo from './SceneDemo';
import VpsPanel, { type VpsStatus } from './VpsPanel';

type Tab = 'prompts' | 'scenes' | 'queue';
const MAX_CUSTOM = 1000;

const STATUS_STYLE: Record<UgcJobStatus, string> = {
  queued: 'text-[#94A3B8]',
  running: 'text-[#FBBF24]',
  sent: 'text-[#34D399]',
  failed: 'text-[#F87171]',
  dropped: 'text-[#64748B]',
  cancelled: 'text-[#64748B]',
};

export default function UgcStudio({ en }: { en: boolean }) {
  const v = (vi: string, e: string) => (en ? e : vi);
  const [tab, setTab] = useState<Tab>('prompts');
  const [category, setCategory] = useState<UgcCategory | 'all'>('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [duration, setDuration] = useState<UgcDuration>(15);
  const [custom, setCustom] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [jobs, setJobs] = useState<UgcJob[]>([]);
  const [vps, setVps] = useState<VpsStatus>('unknown');
  const queueRef = useRef<UgcQueue | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Hàng đợi chỉ tạo một lần. Việc được gửi lên VPS qua API có kiểm tra quyền admin.
  useEffect(() => {
    queueRef.current = createUgcQueue({
      limit: UGC_QUEUE_LIMIT,
      timeoutMs: UGC_JOB_TIMEOUT_MS,
      onChange: setJobs,
      run: async (job) => {
        const res = await fetch('/api/ugc/vps/jobs', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            promptId: job.promptId,
            title: job.title,
            prompt: job.prompt,
            durationSec: job.durationSec,
          }),
        });
        if (res.status === 202) return { ok: true };
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        return { ok: false, error: data.error || `HTTP_${res.status}` };
      },
    });
    // Nhận nội dung từ trang Studio (?prompt=...), chỉ đọc sau khi mount để tránh lệch hydrate
    const p = new URLSearchParams(window.location.search).get('prompt');
    if (p) setCustom(p.slice(0, MAX_CUSTOM));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return UGC_PROMPTS.filter(
      (p) =>
        (category === 'all' || p.category === category) &&
        (!q || p.title.toLowerCase().includes(q) || p.scene.toLowerCase().includes(q))
    );
  }, [category, query]);

  const catLabel = (id: UgcCategory) => {
    const c = UGC_CATEGORIES.find((x) => x.id === id);
    return c ? (en ? c.en : c.vi) : id;
  };

  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const canSend = vps === 'online';

  const enqueuePrompt = (p: UgcPromptItem, d: number) => {
    const q = queueRef.current;
    if (!q) return null;
    return q.enqueue({ promptId: p.id, title: p.title, prompt: buildUgcPrompt(p), durationSec: d });
  };

  const sendSelected = () => {
    if (!canSend) return;
    let count = 0;
    for (const p of UGC_PROMPTS) {
      if (!selected.has(p.id)) continue;
      enqueuePrompt(p, duration);
      count++;
    }
    setSelected(new Set());
    setNotice(v(`Đã xếp ${count} việc vào hàng đợi.`, `Queued ${count} jobs.`));
    setTab('queue');
  };

  const sendCustom = () => {
    if (!canSend) return;
    const text = custom.trim();
    if (text.length < 10) {
      setNotice(v('Lời thoại hoặc mô tả cần ít nhất 10 ký tự.', 'Script or description needs at least 10 characters.'));
      return;
    }
    queueRef.current?.enqueue({
      promptId: 'custom',
      title: customTitle.trim() || v('Video tự nhập', 'Custom video'),
      prompt: `${text} ${UGC_STYLE_SUFFIX}`,
      durationSec: duration,
    });
    setNotice(v('Đã xếp việc tự nhập vào hàng đợi.', 'Custom job queued.'));
    setTab('queue');
  };

  const counts = {
    waiting: jobs.filter((j) => j.status === 'queued').length,
    sent: jobs.filter((j) => j.status === 'sent').length,
    failed: jobs.filter((j) => j.status === 'failed').length,
  };

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'prompts', label: v(`Thư viện prompt (${UGC_PROMPTS.length})`, `Prompt library (${UGC_PROMPTS.length})`), icon: <Film className="w-3.5 h-3.5" /> },
    { id: 'scenes', label: v('Cảnh & chuyển cảnh', 'Scenes & transitions'), icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'queue', label: v(`Hàng đợi (${counts.waiting} chờ)`, `Queue (${counts.waiting} waiting)`), icon: <ListOrdered className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="space-y-6">
      <VpsPanel en={en} onStatus={setVps} />

      <div role="tablist" className="flex flex-wrap gap-2 border-b border-[#1E293B] pb-3">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
              tab === t.id ? 'border-[#34D399] bg-[#34D399]/10 text-[#F8FAFC]' : 'border-[#26324D] text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {notice && (
        <p className="flex items-center justify-between gap-2 rounded-xl border border-[#34D399]/30 bg-[#34D399]/5 px-4 py-2 text-xs text-[#A7F3D0]">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label={v('Đóng', 'Dismiss')}><X className="w-3.5 h-3.5" /></button>
        </p>
      )}

      {tab === 'prompts' && (
        <section className="rounded-2xl border border-[#26324D] bg-[#111A2D] p-5 space-y-5">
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
                  className={`rounded-full border px-3 py-1 text-xs ${
                    category === c ? 'border-[#34D399] text-[#F8FAFC]' : 'border-[#26324D] text-[#94A3B8]'
                  }`}
                >
                  {c === 'all' ? v('Tất cả', 'All') : catLabel(c)}
                </button>
              ))}
            </div>
          </div>

          <ul className="grid gap-2 sm:grid-cols-2">
            {filtered.map((p) => {
              const on = selected.has(p.id);
              return (
                <li key={p.id}>
                  <label
                    className={`flex cursor-pointer gap-3 rounded-xl border p-3 transition-colors ${
                      on ? 'border-[#34D399]/60 bg-[#34D399]/5' : 'border-[#26324D] bg-[#0A0F1A] hover:border-[#334155]'
                    }`}
                  >
                    <input type="checkbox" checked={on} onChange={() => toggle(p.id)} className="mt-1" />
                    <span className="min-w-0 flex-1 space-y-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold">{p.title}</span>
                        <span className="shrink-0 text-[10px] text-[#64748B]">{p.durationSec}s</span>
                      </span>
                      <span className="block text-xs leading-relaxed text-[#94A3B8]">{p.scene}</span>
                      <span className="flex items-center gap-2">
                        <span className="rounded-full bg-[#1E293B] px-2 py-0.5 text-[10px] text-[#94A3B8]">{catLabel(p.category)}</span>
                        <button
                          type="button"
                          disabled={!canSend}
                          onClick={(e) => { e.preventDefault(); enqueuePrompt(p, p.durationSec); setTab('queue'); }}
                          className="text-[10px] font-semibold text-[#34D399] disabled:text-[#475569]"
                          title={canSend ? undefined : v('Cần kết nối VPS trước', 'Connect the VPS first')}
                        >
                          {v('Gửi ngay', 'Send now')}
                        </button>
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
          {filtered.length === 0 && <p className="text-xs text-[#64748B]">{v('Không có prompt khớp.', 'No prompts match.')}</p>}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1E293B] pt-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
              <span>{v('Thời lượng gửi:', 'Duration:')}</span>
              {UGC_DURATIONS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDuration(d)}
                  aria-pressed={duration === d}
                  className={`rounded-full border px-3 py-1 ${duration === d ? 'border-[#34D399] text-[#F8FAFC]' : 'border-[#26324D]'}`}
                >
                  {d}s
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={sendSelected}
              disabled={!canSend || selected.size === 0}
              className="btn-primary btn-sm gap-2 disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              {v(`Gửi ${selected.size} prompt đã chọn`, `Send ${selected.size} selected`)}
            </button>
          </div>

          <details className="rounded-xl border border-[#26324D] bg-[#0A0F1A] p-4">
            <summary className="cursor-pointer text-sm font-semibold">{v('Hoặc viết lời thoại riêng', 'Or write your own script')}</summary>
            <div className="mt-3 space-y-3">
              <input
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                maxLength={120}
                placeholder={v('Tên việc (không bắt buộc)', 'Job name (optional)')}
                className="w-full rounded-xl border border-[#26324D] bg-[#111A2D] p-2.5 text-sm focus:border-[#34D399] focus:outline-none"
              />
              <textarea
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
                maxLength={MAX_CUSTOM}
                rows={4}
                placeholder={v('Người mẫu giới thiệu sản phẩm và nói cảm nhận…', 'The model introduces the product and shares a review…')}
                className="w-full resize-none rounded-xl border border-[#26324D] bg-[#111A2D] p-3 text-sm leading-relaxed placeholder:text-[#475569] focus:border-[#34D399] focus:outline-none"
              />
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#64748B]">{custom.length}/{MAX_CUSTOM}</span>
                <button type="button" onClick={sendCustom} disabled={!canSend} className="btn-primary btn-sm gap-2 disabled:opacity-50">
                  <Send className="w-3.5 h-3.5" />
                  {v('Xếp vào hàng đợi', 'Add to queue')}
                </button>
              </div>
            </div>
          </details>
        </section>
      )}

      {tab === 'scenes' && (
        <section className="rounded-2xl border border-[#26324D] bg-[#111A2D] p-5">
          <SceneDemo en={en} />
        </section>
      )}

      {tab === 'queue' && (
        <section className="rounded-2xl border border-[#26324D] bg-[#111A2D] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#94A3B8]">
              {v(
                `Gửi tuần tự: mỗi lúc một việc. Tối đa ${UGC_QUEUE_LIMIT} việc chờ, quá thì bỏ việc cũ nhất.`,
                `Sent one at a time. Up to ${UGC_QUEUE_LIMIT} waiting; the oldest is dropped when full.`
              )}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => queueRef.current?.clearWaiting()}
                disabled={counts.waiting === 0}
                className="btn-ghost btn-sm gap-1.5 disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {v('Xoá việc đang chờ', 'Clear waiting')}
              </button>
            </div>
          </div>

          <p className="text-xs text-[#64748B]">
            {v(`Đã gửi: ${counts.sent} · Lỗi: ${counts.failed}`, `Sent: ${counts.sent} · Failed: ${counts.failed}`)}
          </p>

          {jobs.length === 0 && <p className="text-sm text-[#64748B]">{v('Chưa có việc nào.', 'No jobs yet.')}</p>}
          <ul className="space-y-2">
            {[...jobs].reverse().map((j) => (
              <li key={j.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#26324D] bg-[#0A0F1A] px-4 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{j.title}</p>
                  <p className={`text-xs ${STATUS_STYLE[j.status]}`}>
                    {statusLabel(j.status, en)}
                    {j.error ? ` · ${j.error}` : ''}
                    {' · '}{j.durationSec}s
                  </p>
                </div>
                {j.status === 'queued' && (
                  <button type="button" onClick={() => queueRef.current?.cancel(j.id)} className="btn-ghost btn-sm gap-1">
                    <X className="w-3 h-3" />
                    {v('Bỏ', 'Cancel')}
                  </button>
                )}
                {j.status === 'sent' && <Check className="w-4 h-4 text-[#34D399]" />}
              </li>
            ))}
          </ul>
          <p className="text-xs text-[#64748B]">
            {v(
              'Gửi thành công nghĩa là VPS đã nhận việc. Video hoàn tất sẽ cập nhật sau khi có callback từ VPS.',
              'Sent means the VPS accepted the job. The finished video will appear after a callback from the VPS.'
            )}
          </p>
        </section>
      )}
    </div>
  );
}

function statusLabel(s: UgcJobStatus, en: boolean): string {
  const map: Record<UgcJobStatus, [string, string]> = {
    queued: ['Đang chờ', 'Waiting'],
    running: ['Đang gửi', 'Sending'],
    sent: ['Đã gửi lên VPS', 'Sent to VPS'],
    failed: ['Lỗi', 'Failed'],
    dropped: ['Bị bỏ (hàng đợi đầy)', 'Dropped (queue full)'],
    cancelled: ['Đã bỏ', 'Cancelled'],
  };
  return en ? map[s][1] : map[s][0];
}
