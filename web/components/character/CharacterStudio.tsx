'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Download, ImageIcon, Loader2, RotateCcw, ShieldAlert, Upload, X } from 'lucide-react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { imageCreditCost } from '@/config/pricing';
import type { VideoJob } from '@/lib/types';
import { CHARACTER_IDEAS, MAX_DESCRIPTION, sanitizeEnrichedDescription } from '@/lib/character/neutral-prompt';
import {
  buildViewPrompt, expressionWarning, PRIMARY_VIEW, VIEWS, VIEW_INFO, VIEW_ASPECT, type ViewId,
} from '@/lib/character/four-views';
import { uploadReferenceFiles } from '@/lib/character/references';
import { pick } from '@/lib/i18n/pick';
import type { Locale } from '@/lib/i18n/config';

const TERMINAL = ['done', 'failed', 'cancelled', 'refunded'];
const POLL_MS = 3000;
const ACCEPT = 'image/png,image/jpeg,image/webp';
const MAX_REF_BYTES = 10 * 1024 * 1024;

type SlotStatus = 'idle' | 'queued' | 'running' | 'done' | 'failed';
interface Slot {
  status: SlotStatus;
  jobId?: string;
  error?: string;
}

const emptySlots = (): Record<ViewId, Slot> => ({ front: { status: 'idle' }, left: { status: 'idle' }, back: { status: 'idle' }, right: { status: 'idle' } });

/**
 * Tạo nhân vật bốn góc: chính diện, nghiêng trái, sau lưng, nghiêng phải. Mỗi góc là một job ảnh FLUX.
 * Nền xám, mặt bình thản. Không có seed cho job ảnh nên nhất quán nhân vật dựa vào ảnh tham chiếu:
 * góc chính diện làm mẫu cho ba góc còn lại (hoặc ảnh người dùng tải lên làm mẫu cho cả bốn).
 */
export default function CharacterStudio() {
  const locale = useLocale();
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));
  const perImage = imageCreditCost();

  const [description, setDescription] = useState('');
  const [refFile, setRefFile] = useState<File | null>(null);
  const [refPreview, setRefPreview] = useState<string | null>(null);
  const [slots, setSlots] = useState<Record<ViewId, Slot>>(emptySlots);
  const [generating, setGenerating] = useState(false);
  const isTerminal = (st: SlotStatus) => st === 'done' || st === 'failed';
  const allTerminal = VIEWS.every((view) => isTerminal(slots[view].status));
  // Đang bận khi đã bắt đầu, còn góc chưa xong, và góc chính diện chưa thất bại.
  const busy = generating && !allTerminal && slots[PRIMARY_VIEW].status !== 'failed';
  const [error, setError] = useState<string | null>(null);
  const [enhanceSource, setEnhanceSource] = useState<'gemini' | 'template' | null>(null);

  const timers = useRef(new Map<string, ReturnType<typeof setInterval>>());
  const promptsRef = useRef<Partial<Record<ViewId, string>>>({});
  const refPathRef = useRef<string | null>(null);
  // Bản phản chiếu bằng state của refPathRef, để giao diện đọc được khi render.
  const [refPath, setRefPath] = useState<string | null>(null);
  const secondaryStarted = useRef(false);
  const refFileRef = useRef<File | null>(null);

  const trimmed = description.trim();
  const expWarn = useMemo(() => (trimmed ? expressionWarning(trimmed) : null), [trimmed]);
  const frontProbe = useMemo(
    () => (trimmed.length >= 10 ? buildViewPrompt({ description: trimmed, view: PRIMARY_VIEW, hasReference: !!refFile }) : null),
    [trimmed, refFile],
  );

  const stopAll = () => {
    timers.current.forEach((t) => clearInterval(t));
    timers.current.clear();
  };
  useEffect(() => () => stopAll(), []);
  useEffect(() => {
    refFileRef.current = refFile;
  }, [refFile]);
  useEffect(() => {
    if (!refFile) {
      setRefPreview(null);
      return;
    }
    const url = URL.createObjectURL(refFile);
    setRefPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [refFile]);

  const patch = (view: ViewId, p: Partial<Slot>) => setSlots((s) => ({ ...s, [view]: { ...s[view], ...p } }));

  /** Gửi một job ảnh cho một góc. */
  const submitView = async (view: ViewId, refs: string[]) => {
    const prompt = promptsRef.current[view];
    if (!prompt) {
      patch(view, { status: 'failed', error: v('Chưa có prompt cho góc này.', 'No prompt for this view.') });
      return;
    }
    patch(view, { status: 'queued', error: undefined, jobId: undefined });
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: 'image', imageService: 'flux', prompt, aspectRatio: VIEW_ASPECT, referenceImages: refs }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        patch(view, { status: 'failed', error: data?.error?.message || v('Không tạo được ảnh.', 'Could not create the image.') });
        return;
      }
      const jobId = (data.job as VideoJob).id;
      patch(view, { jobId });
      watch(view, jobId);
    } catch {
      patch(view, { status: 'failed', error: v('Lỗi kết nối máy chủ.', 'Connection error.') });
    }
  };

  /** Theo dõi một job đến khi kết thúc, cập nhật đúng ô của góc đó. */
  const watch = (view: ViewId, jobId: string) => {
    const key = `${view}:${jobId}`;
    const tick = async () => {
      try {
        const res = await fetch(`/api/jobs/${jobId}`);
        if (!res.ok) return;
        const job = (await res.json()).job as VideoJob;
        if (TERMINAL.includes(job.status)) {
          const t = timers.current.get(key);
          if (t) clearInterval(t);
          timers.current.delete(key);
          if (job.status === 'done') {
            patch(view, { status: 'done' });
            if (view === PRIMARY_VIEW && !refFileRef.current && !secondaryStarted.current) {
              void startSecondary(jobId);
            }
          } else {
            patch(view, { status: 'failed', error: job.error || v('Ảnh không tạo được.', 'The image could not be created.') });
          }
        } else {
          patch(view, { status: job.status === 'running' ? 'running' : 'queued' });
        }
      } catch {
        /* thử lại ở lần tick sau */
      }
    };
    void tick();
    timers.current.set(key, setInterval(tick, POLL_MS));
  };

  /** Góc chính diện xong: lấy ảnh đó làm tham chiếu và tạo ba góc còn lại. */
  const startSecondary = async (frontJobId: string) => {
    secondaryStarted.current = true;
    try {
      const res = await fetch(`/api/jobs/${frontJobId}/reference`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error?.message || v('Không dùng được ảnh chính diện làm mẫu.', 'Could not use the front view as a reference.'));
      }
      const path = data.path as string;
      refPathRef.current = path;
      setRefPath(path);
      for (const view of VIEWS) {
        if (view === PRIMARY_VIEW) continue;
        void submitView(view, [path]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : v('Không dùng được ảnh chính diện làm mẫu.', 'Could not use the front view as a reference.'));
      for (const view of VIEWS) if (view !== PRIMARY_VIEW) patch(view, { status: 'failed', error: v('Chưa có ảnh mẫu', 'No reference yet') });
      setGenerating(false);
    }
  };

  const generate = async () => {
    setError(null);
    stopAll();
    secondaryStarted.current = false;
    refPathRef.current = null;
    setRefPath(null);
    setEnhanceSource(null);
    setSlots(emptySlots());

    if (trimmed.length < 10 || trimmed.length > MAX_DESCRIPTION) {
      setError(v(`Mô tả cần từ 10 đến ${MAX_DESCRIPTION} ký tự.`, `The description must be between 10 and ${MAX_DESCRIPTION} characters.`));
      return;
    }
    setGenerating(true);

    // Làm giàu mô tả bằng Gemini (máy chủ). Lỗi hoặc không đạt thì dùng mô tả gốc.
    let description = trimmed;
    let source: 'gemini' | 'template' = 'template';
    try {
      const r = await fetch('/api/character/enhance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: trimmed, framing: 'full' }),
      });
      if (r.ok) {
        const d = await r.json();
        const clean = sanitizeEnrichedDescription(d.description, trimmed);
        if (clean) {
          description = clean;
          source = 'gemini';
        }
      }
    } catch {
      /* mất mạng: dùng mô tả gốc */
    }
    setEnhanceSource(source);
    const enriched = source === 'gemini';

    const hasUserRef = !!refFile;
    const built: Partial<Record<ViewId, string>> = {};
    for (const view of VIEWS) {
      const r = buildViewPrompt({ description, view, hasReference: view === PRIMARY_VIEW ? hasUserRef : true, enriched });
      if (!r.ok) {
        setError(v(r.reason.vi, r.reason.en));
        setGenerating(false);
        return;
      }
      built[view] = r.prompt;
    }
    promptsRef.current = built;

    try {
      if (hasUserRef && refFile) {
        const [path] = await uploadReferenceFiles([refFile], locale);
        refPathRef.current = path;
        setRefPath(path);
        secondaryStarted.current = true;
        for (const view of VIEWS) void submitView(view, [path]);
      } else {
        // Không có ảnh của người dùng: chính diện tạo trước, ba góc còn lại chờ nó.
        await submitView(PRIMARY_VIEW, []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : v('Không gửi được yêu cầu.', 'Could not send the request.'));
      setGenerating(false);
    }
  };

  const retryView = (view: ViewId) => {
    if (busy && view !== PRIMARY_VIEW) return;
    setError(null);
    if (view !== PRIMARY_VIEW && !refPathRef.current) {
      setError(v('Cần ảnh chính diện hoàn thành trước để làm mẫu.', 'The front view must finish first to use as a reference.'));
      return;
    }
    const refs = view === PRIMARY_VIEW ? (refPathRef.current && refFile ? [refPathRef.current] : []) : [refPathRef.current as string];
    setGenerating(true);
    void submitView(view, refs);
  };

  const downloadAll = () => {
    VIEWS.forEach((view, i) => {
      const jobId = slots[view].jobId;
      if (slots[view].status !== 'done' || !jobId) return;
      setTimeout(() => {
        const a = document.createElement('a');
        a.href = `/api/videos/${jobId}`;
        a.download = `nhan-vat-${view}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }, i * 400);
    });
  };

  const onPickRef = (files: FileList | null) => {
    const f = files?.[0];
    if (!f) return;
    if (!ACCEPT.split(',').includes(f.type)) {
      setError(v('Ảnh tham chiếu phải là PNG, JPG hoặc WebP.', 'The reference must be a PNG, JPG or WebP image.'));
      return;
    }
    if (f.size > MAX_REF_BYTES) {
      setError(v('Ảnh tham chiếu tối đa 10 MB.', 'The reference image must be at most 10 MB.'));
      return;
    }
    setError(null);
    setRefFile(f);
  };

  const doneCount = VIEWS.filter((view) => slots[view].status === 'done').length;
  const canGenerate = !busy && trimmed.length >= 10 && (!frontProbe || frontProbe.ok);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 text-[#F8FAFC]">
      <header>
        <h1 className="text-xl font-extrabold">{v('Tạo nhân vật · bốn góc', 'Character sheet · four views')}</h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          {v(
            'Mô tả nhân vật, nhận về bốn ảnh toàn thân: chính diện, nghiêng trái, sau lưng, nghiêng phải. Nền xám trung tính.',
            'Describe a character and get four full-body images: front, left profile, back and right profile. Neutral grey backdrop.',
          )}
        </p>
      </header>

      {/* Nhắc nhở về biểu cảm */}
      <div role="note" className="flex gap-3 rounded-xl border border-[#FF9F1C]/40 bg-[#FF9F1C]/10 p-4 text-sm">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#FF9F1C]" />
        <div className="leading-relaxed">
          <p className="font-semibold text-[#FDE68A]">
            {v('Không nên thêm biểu cảm vào mô tả', 'Do not add an expression to the description')}
          </p>
          <p className="text-[#E2E8F0]">
            {v(
              'Nhân vật tham chiếu luôn có mặt bình thản, mắt nhìn thẳng và miệng khép hờ. Nếu mô tả có cười, khóc hay giận, biểu cảm đó sẽ không xuất hiện và có thể làm ảnh các góc không khớp nhau.',
              'Reference characters always have a calm face, eyes forward and a relaxed closed mouth. If the description says smiling, crying or angry, that expression will not appear and can make the views disagree.',
            )}
          </p>
        </div>
      </div>

      <section className="flex flex-col gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold">{v('Mô tả nhân vật', 'Character description')}</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            maxLength={MAX_DESCRIPTION}
            disabled={busy}
            placeholder={v('Ví dụ: nữ kiếm khách trẻ, tóc đen buộc cao, áo choàng xanh đậm, găng tay da', 'e.g. young female swordswoman, black hair tied high, deep blue hooded robe, leather gloves')}
            className="w-full rounded-lg border border-white/10 bg-[#0F172A] px-3 py-2 text-sm outline-none focus:border-[#FF9F1C] disabled:opacity-60"
          />
          <span className="self-end font-mono text-[11px] text-[#64748B]">{description.length}/{MAX_DESCRIPTION}</span>
        </label>

        {expWarn && (
          <p role="alert" className="flex items-start gap-2 rounded-lg border border-amber-400/40 bg-amber-400/10 p-3 text-xs text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            {v(expWarn.vi, expWarn.en)}
          </p>
        )}

        <div className="flex flex-wrap gap-1.5">
          {CHARACTER_IDEAS.map((idea) => (
            <button
              key={idea.en}
              type="button"
              onClick={() => setDescription(pick(locale, { en: idea.en, vi: idea.vi }))}
              disabled={busy}
              className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-[#CBD5E1] hover:border-white/25 disabled:opacity-40"
            >
              {pick(locale, { en: idea.en.slice(0, 40) + '…', vi: idea.vi.slice(0, 40) + '…' })}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 rounded-xl border border-white/10 bg-[#111B2E] p-3">
          <span className="text-sm font-semibold">{v('Ảnh mẫu (không bắt buộc)', 'Reference image (optional)')}</span>
          <p className="text-xs text-[#94A3B8]">
            {refFile
              ? v('Ảnh này sẽ làm mẫu cho cả bốn góc, nên nhân vật giữ đúng như trong ảnh.', 'This image is the reference for all four views, so the character matches it.')
              : v('Không có ảnh mẫu: góc chính diện được tạo trước, rồi dùng nó làm mẫu cho ba góc còn lại.', 'Without a reference: the front view is made first and then used as the reference for the other three.')}
          </p>
          {refPreview ? (
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={refPreview} alt={v('Ảnh mẫu đã chọn', 'Selected reference')} className="h-20 w-20 rounded-md border border-white/10 object-cover" />
              <button type="button" onClick={() => setRefFile(null)} disabled={busy} className="flex items-center gap-1 rounded-md border border-white/10 px-2 py-1 text-xs hover:border-white/25 disabled:opacity-40">
                <X className="h-3.5 w-3.5" />
                {v('Bỏ ảnh', 'Remove')}
              </button>
            </div>
          ) : (
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-white/20 px-3 py-3 text-xs text-[#CBD5E1] hover:border-white/40">
              <Upload className="h-4 w-4" />
              {v('Chọn ảnh PNG, JPG hoặc WebP (tối đa 10 MB)', 'Choose a PNG, JPG or WebP image (max 10 MB)')}
              <input type="file" accept={ACCEPT} className="hidden" disabled={busy} onChange={(e) => { onPickRef(e.target.files); e.target.value = ''; }} />
            </label>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={generate}
            disabled={!canGenerate}
            className="flex items-center gap-2 rounded-lg bg-[#FF9F1C] px-4 py-2 text-sm font-bold text-[#0B1220] hover:brightness-110 disabled:opacity-40"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImageIcon className="h-4 w-4" />}
            {busy ? v('Đang tạo…', 'Generating…') : v(`Tạo 4 góc · ${4 * perImage} credit`, `Create 4 views · ${4 * perImage} credits`)}
          </button>
          {frontProbe && !frontProbe.ok && (
            <span className="text-xs text-amber-300">{v(frontProbe.reason.vi, frontProbe.reason.en)}</span>
          )}
          {enhanceSource && (
            <span className="text-xs text-[#94A3B8]">
              {enhanceSource === 'gemini' ? v('Mô tả đã được Gemini tối ưu', 'Description optimised by Gemini') : v('Dùng mô tả gốc và prompt mẫu', 'Using your description and the template')}
            </span>
          )}
        </div>
        {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      </section>

      {/* Bốn góc */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {VIEWS.map((view) => (
          <ViewCard
            key={view}
            view={view}
            slot={slots[view]}
            locale={locale}
            canRetry={!busy && (slots[view].status === 'failed') && (view === PRIMARY_VIEW || !!refPath)}
            onRetry={() => retryView(view)}
          />
        ))}
      </section>

      {doneCount === 4 && (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={downloadAll} className="flex items-center gap-2 rounded-lg bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/20">
            <Download className="h-4 w-4" />
            {v('Tải cả 4 góc', 'Download all 4 views')}
          </button>
          <span className="flex items-center gap-1 text-xs text-[#94A3B8]">
            <RotateCcw className="h-3.5 w-3.5" />
            {v('Muốn đổi một góc, bấm Làm lại trên góc đó.', 'To change one view, press Retry on that view.')}
          </span>
        </div>
      )}
      {!busy && doneCount < 4 && slots[PRIMARY_VIEW].status === 'done' && refPath === null && (
        <p className="text-xs text-amber-300">{v('Không lấy được ảnh mẫu, thử lại góc chính diện.', 'Could not get the reference, retry the front view.')}</p>
      )}
    </div>
  );
}

function ViewCard({ view, slot, locale, canRetry, onRetry }: { view: ViewId; slot: Slot; locale: Locale; canRetry: boolean; onRetry: () => void }) {
  const info = VIEW_INFO[view];
  const label = pick(locale, { en: info.label.en, vi: info.label.vi });
  const hint = pick(locale, { en: info.hint.en, vi: info.hint.vi });
  const statusText: Record<SlotStatus, string> = {
    idle: pick(locale, { en: 'Waiting', vi: 'Chờ' }),
    queued: pick(locale, { en: 'Queued', vi: 'Đang xếp hàng' }),
    running: pick(locale, { en: 'Generating', vi: 'Đang vẽ' }),
    done: pick(locale, { en: 'Done', vi: 'Xong' }),
    failed: pick(locale, { en: 'Failed', vi: 'Lỗi' }),
  };
  const busyStatus = slot.status === 'queued' || slot.status === 'running';
  return (
    <article className="flex flex-col gap-2 rounded-xl border border-white/10 bg-[#111B2E] p-3" data-view={view} data-status={slot.status}>
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-bold">{label}</h2>
          <p className="truncate text-[11px] text-[#94A3B8]">{hint}</p>
        </div>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
          slot.status === 'done' ? 'bg-[#7BD36A]/20 text-[#7BD36A]' : slot.status === 'failed' ? 'bg-red-500/20 text-red-300' : 'bg-white/10 text-[#CBD5E1]'
        }`}>
          {busyStatus && <Loader2 className="mr-1 inline h-3 w-3 animate-spin" />}
          {statusText[slot.status]}
        </span>
      </div>

      <div className="flex aspect-[9/16] max-h-80 items-center justify-center overflow-hidden rounded-lg bg-[#A8ABB2]">
        {slot.status === 'done' && slot.jobId ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={`/api/videos/${slot.jobId}`} alt={`${label}`} className="h-full w-full object-contain" />
        ) : (
          <span className="px-4 text-center text-xs text-[#374151]">
            {slot.status === 'failed' ? (slot.error ?? (pick(locale, { en: 'Failed', vi: 'Lỗi' }))) : busyStatus ? (pick(locale, { en: 'Drawing…', vi: 'Đang vẽ…' })) : ''}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        {slot.status === 'done' && slot.jobId && (
          <a href={`/api/videos/${slot.jobId}`} download={`nhan-vat-${view}.png`} className="flex items-center gap-1 rounded-md bg-white/10 px-2.5 py-1.5 text-xs font-semibold hover:bg-white/20">
            <Download className="h-3.5 w-3.5" />
            {pick(locale, { en: 'Download', vi: 'Tải về' })}
          </a>
        )}
        {slot.status === 'failed' && (
          <button type="button" onClick={onRetry} disabled={!canRetry} className="flex items-center gap-1 rounded-md border border-white/10 px-2.5 py-1.5 text-xs hover:border-white/25 disabled:opacity-40">
            <RotateCcw className="h-3.5 w-3.5" />
            {pick(locale, { en: 'Retry', vi: 'Làm lại' })}
          </button>
        )}
      </div>
    </article>
  );
}
