'use client';

import React, { useEffect, useState } from 'react';
import { removeGeminiWatermarkFromVideo, supportsVideoRemoval } from '@/lib/gemini-watermark/remove';

// Danh sách model phải khớp với cầu nối (flow-bridge/flow/labels.ts)
const VIDEO_MODELS: Record<string, string> = {
  'veo-3.1-lite': 'Veo 3.1 - Lite',
  'veo-3.1-fast': 'Veo 3.1 - Fast',
  'veo-3.1-quality': 'Veo 3.1 - Quality',
  'omni-flash': 'Omni 1.2 Flash',
};
const IMAGE_MODELS: Record<string, string> = {
  'nano-banana-pro': 'Nano Banana Pro',
  'nano-banana-2': 'Nano Banana 2.1',
  'nano-banana-2-lite': 'Nano Banana 2 Lite',
};

// Giới hạn phía trình duyệt. Cầu nối cũng kiểm tra lại.
const MAX_FILES = 4;
const MAX_FILE_MB = 200;

type JobStatus = 'queued' | 'running' | 'completed' | 'failed';

interface Job {
  id: string;
  kind: 'video' | 'image';
  status: JobStatus;
  createdAt: string;
  prompt: string;
  auto_confirm: boolean;
  result?: { status?: string; files?: string[] };
  error?: { code?: string; message?: string };
}

// Chỉ có trạng thái đăng nhập từng tài khoản. Không có tên hay link project.
interface StatusBody {
  ok: boolean;
  connected?: boolean;
  logged_in?: boolean;
  accounts?: { key: string; connected: boolean; logged_in: boolean }[];
  queued?: number;
  running?: number;
  message?: string;
  code?: string;
}

const baseName = (p: string) => p.split(/[\\/]/).pop() ?? p;
const fileUrl = (name: string) => `/api/progen/files/${encodeURIComponent(name)}`;

const JOB_STATUS: Record<JobStatus, { label: string; cls: string }> = {
  queued: { label: 'đang chờ', cls: 'bg-[#26324D] text-[#CBD5E1]' },
  running: { label: 'đang chạy', cls: 'bg-[#FCD34D]/10 text-[#FCD34D]' },
  completed: { label: 'xong', cls: 'bg-[#34D399]/10 text-[#6EE7B7]' },
  failed: { label: 'lỗi', cls: 'bg-[#F87171]/10 text-[#FCA5A5]' },
};

const inputCls =
  'w-full rounded-xl border border-[#26324D] bg-[#0A0F1A] px-3 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#475569] focus:border-[#34D399] focus:outline-none focus:ring-2 focus:ring-[#34D399]/20';
const labelCls = 'mb-1.5 block text-xs font-semibold text-[#94A3B8]';
const cardCls = 'rounded-2xl border border-[#26324D] bg-[#111A2E] p-4 sm:p-5';
const primaryBtn =
  'inline-flex items-center justify-center rounded-full bg-[#FF9F1C] px-6 py-2.5 text-sm font-bold text-[#0B1220] shadow-lg transition-all hover:bg-[#FFB347] disabled:cursor-not-allowed disabled:opacity-40';
const secondaryBtn =
  'inline-flex items-center justify-center rounded-full border border-[#26324D] px-5 py-2.5 text-sm text-[#CBD5E1] transition-all hover:border-[#34D399] hover:bg-[#162238] disabled:cursor-not-allowed disabled:opacity-40';

export default function ProgenPanel() {
  const [kind, setKind] = useState<'video' | 'image'>('video');
  const [prompt, setPrompt] = useState('');
  const [model, setModel] = useState('omni-flash');
  const [ratio, setRatio] = useState<'9:16' | '16:9'>('9:16');
  const [duration, setDuration] = useState<4 | 6 | 8 | 10>(8);
  const [count, setCount] = useState(1);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [status, setStatus] = useState<StatusBody | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);

  const models = kind === 'video' ? VIDEO_MODELS : IMAGE_MODELS;

  useEffect(() => {
    setModel(kind === 'video' ? 'omni-flash' : 'nano-banana-pro');
    setRatio('9:16');
  }, [kind]);

  async function loadStatus() {
    try {
      const res = await fetch('/api/progen/status', { cache: 'no-store' });
      setStatus((await res.json()) as StatusBody);
    } catch {
      setStatus({ ok: false, message: 'Không kết nối được trạng thái cầu nối' });
    }
  }

  async function loadJobs() {
    try {
      const res = await fetch('/api/progen/jobs', { cache: 'no-store' });
      const body = (await res.json()) as { ok: boolean; jobs?: Job[] };
      if (body.ok && body.jobs) setJobs(body.jobs);
    } catch {
      /* giữ danh sách cũ */
    }
  }

  useEffect(() => {
    void loadStatus();
    void loadJobs();
    const a = setInterval(() => void loadStatus(), 10000);
    const b = setInterval(() => void loadJobs(), 4000);
    return () => {
      clearInterval(a);
      clearInterval(b);
    };
  }, []);

  // Tải một file lên VPS bằng link có chữ ký. Trả về tên file để gửi kèm yêu cầu.
  async function uploadOne(file: File): Promise<string> {
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    const ticketRes = await fetch('/api/progen/upload-ticket', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ext }),
    });
    const ticket = (await ticketRes.json()) as { ok: boolean; url?: string; message?: string };
    if (!ticketRes.ok || !ticket.ok || !ticket.url) throw new Error(ticket.message ?? 'Không lấy được link tải lên');
    const up = await fetch(ticket.url, {
      method: 'POST',
      headers: { 'content-type': 'application/octet-stream' },
      body: file,
    });
    const body = (await up.json()) as { ok: boolean; id?: string; message?: string; code?: string };
    if (!up.ok || !body.ok || !body.id) throw new Error(`${file.name}: ${body.message ?? body.code ?? up.status}`);
    return body.id;
  }

  async function submit(autoConfirm: boolean) {
    if (autoConfirm && !window.confirm('Gửi thật sẽ tốn credit Google Flow. Tiếp tục?')) return;
    setBusy(true);
    setMessage({
      text: files.length > 0 ? 'Đang tải asset lên…' : autoConfirm ? 'Đang gửi…' : 'Đang chuẩn bị (không gửi)…',
      ok: true,
    });
    try {
      const referenceIds: string[] = [];
      for (const file of files) referenceIds.push(await uploadOne(file));
      const payload =
        kind === 'video'
          ? { kind, prompt, model, ratio, duration, reference_ids: referenceIds, auto_confirm: autoConfirm }
          : { kind, prompt, model, ratio, count, reference_ids: referenceIds, auto_confirm: autoConfirm };
      const res = await fetch('/api/progen/generate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const body = (await res.json()) as { ok: boolean; job_id?: string; message?: string; code?: string };
      if (res.ok && body.ok) {
        setMessage({ text: `Đã nhận yêu cầu ${body.job_id?.slice(0, 8)}. Theo dõi bên dưới.`, ok: true });
        setFiles([]);
        void loadJobs();
      } else {
        setMessage({ text: `Lỗi: ${body.message ?? body.code ?? res.status}`, ok: false });
      }
    } catch (err) {
      setMessage({ text: `Lỗi: ${err instanceof Error ? err.message : String(err)}`, ok: false });
    } finally {
      setBusy(false);
    }
  }

  const accounts = status?.accounts ?? [];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <header>
        <span className="inline-flex rounded-full border border-[#FF9F1C]/20 bg-[#FF9F1C]/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-[#FF9F1C]">
          Chỉ admin
        </span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#F8FAFC] sm:text-3xl">Thử nghiệm Google Flow</h1>
        <p className="mt-2 max-w-2xl text-sm text-[#CBD5E1] sm:text-base">
          Tạo video hoặc ảnh bằng Google Flow. Hệ thống tự xoay vòng giữa các project, bạn không cần chọn. Gửi thật sẽ tốn credit Flow.
        </p>
      </header>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <section className={cardCls}>
          <h2 className="text-base font-semibold text-[#F8FAFC]">Yêu cầu mới</h2>

          <div className="mt-4">
            <span className={labelCls}>Loại</span>
            <div className="inline-flex rounded-xl border border-[#26324D] bg-[#0A0F1A] p-1">
              {(['video', 'image'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={kind === k}
                  onClick={() => setKind(k)}
                  className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors ${
                    kind === k ? 'bg-[#FF9F1C] text-[#0B1220]' : 'text-[#CBD5E1] hover:text-[#F8FAFC]'
                  }`}
                >
                  {k === 'video' ? 'Video' : 'Ảnh'}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4">
            <label className={labelCls} htmlFor="prompt">Mô tả cảnh</label>
            <textarea
              id="prompt"
              className={`${inputCls} min-h-[120px] resize-y leading-relaxed`}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ví dụ: Một cô gái đi bộ trên bãi biển lúc hoàng hôn, ánh sáng vàng, quay chậm"
            />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls} htmlFor="model">Model</label>
              <select id="model" className={inputCls} value={model} onChange={(e) => setModel(e.target.value)}>
                {Object.entries(models).map(([id, label]) => (
                  <option key={id} value={id}>{label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls} htmlFor="ratio">Tỉ lệ</label>
              <select id="ratio" className={inputCls} value={ratio} onChange={(e) => setRatio(e.target.value as '9:16' | '16:9')}>
                <option value="9:16">9:16 (dọc)</option>
                <option value="16:9">16:9 (ngang)</option>
              </select>
            </div>
            {kind === 'video' ? (
              <div>
                <label className={labelCls} htmlFor="duration">Thời lượng (giây)</label>
                <select
                  id="duration"
                  className={inputCls}
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value) as 4 | 6 | 8 | 10)}
                >
                  <option value={4}>4</option>
                  <option value={6}>6</option>
                  <option value={8}>8</option>
                  <option value={10}>10 (chỉ Omni Flash)</option>
                </select>
              </div>
            ) : (
              <div>
                <label className={labelCls} htmlFor="count">Số ảnh</label>
                <select id="count" className={inputCls} value={count} onChange={(e) => setCount(Number(e.target.value))}>
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="mt-4">
            <span className={labelCls}>Asset tham chiếu (ảnh hoặc video, tối đa {MAX_FILES})</span>
            <label
              htmlFor="assets"
              className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-[#26324D] bg-[#0A0F1A] px-4 py-5 text-center text-sm text-[#94A3B8] transition-colors hover:border-[#34D399] hover:text-[#F8FAFC]"
            >
              <span>{files.length > 0 ? `Đã chọn ${files.length} file. Bấm để chọn lại.` : 'Bấm để chọn ảnh hoặc video'}</span>
              <span className="text-xs text-[#475569]">PNG, JPG, WEBP, MP4, WEBM, MOV · tối đa {MAX_FILE_MB} MB mỗi file</span>
            </label>
            <input
              id="assets"
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp,video/mp4,video/webm,video/quicktime"
              className="sr-only"
              onChange={(e) => {
                const picked = Array.from(e.target.files ?? []);
                const tooBig = picked.find((f) => f.size > MAX_FILE_MB * 1024 * 1024);
                if (tooBig) {
                  setMessage({ text: `${tooBig.name} vượt ${MAX_FILE_MB} MB`, ok: false });
                  e.target.value = '';
                  return;
                }
                if (picked.length > MAX_FILES) {
                  setMessage({ text: `Chỉ tối đa ${MAX_FILES} asset`, ok: false });
                  e.target.value = '';
                  return;
                }
                setFiles(picked);
              }}
            />
            {files.length > 0 && (
              <ul className="mt-2 space-y-1 text-xs text-[#94A3B8]">
                {files.map((f) => (
                  <li key={f.name + f.size} className="truncate">
                    {f.name} · {(f.size / 1024 / 1024).toFixed(1)} MB
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button type="button" disabled={busy || !prompt.trim()} onClick={() => void submit(false)} className={secondaryBtn}>
              Kiểm tra trước (0 credit)
            </button>
            <button type="button" disabled={busy || !prompt.trim()} onClick={() => void submit(true)} className={primaryBtn}>
              Tạo thật (tốn credit)
            </button>
          </div>
          {message && (
            <p className={`mt-3 text-sm ${message.ok ? 'text-[#6EE7B7]' : 'text-[#FCA5A5]'}`} role="status">
              {message.text}
            </p>
          )}
        </section>

        <aside className={`${cardCls} h-fit text-sm`}>
          <h2 className="text-base font-semibold text-[#F8FAFC]">Trạng thái cầu nối</h2>
          {!status && <p className="mt-3 text-[#94A3B8]">Đang kiểm tra…</p>}
          {status && !status.ok && (
            <p className="mt-3 text-[#FCA5A5]">{status.message ?? status.code ?? 'Không có phản hồi'}</p>
          )}
          {status?.ok && (
            <ul className="mt-3 space-y-3">
              {accounts.map((a, i) => (
                <li key={a.key} className="flex items-start gap-2.5">
                  <span
                    aria-hidden
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${a.logged_in ? 'bg-[#34D399]' : 'bg-[#F87171]'}`}
                  />
                  <span className="text-[#CBD5E1]">
                    Tài khoản {i + 1}:{' '}
                    <span className="text-[#F8FAFC]">
                      {a.logged_in ? 'đã đăng nhập Flow' : a.connected ? 'đã mở, chưa đăng nhập' : 'chưa mở (tự mở khi cần)'}
                    </span>
                  </span>
                </li>
              ))}
              <li className="text-[#94A3B8]">Việc đang chờ: {status.queued ?? 0} · đang chạy: {status.running ?? 0}</li>
            </ul>
          )}
        </aside>
      </div>

      <section className={`${cardCls} mt-4`}>
        <h2 className="text-base font-semibold text-[#F8FAFC]">Yêu cầu gần đây</h2>
        {jobs.length === 0 && <p className="mt-3 text-sm text-[#94A3B8]">Chưa có yêu cầu nào.</p>}
        <ul className="mt-3 space-y-3">
          {jobs.map((job) => (
            <JobRow key={job.id} job={job} />
          ))}
        </ul>
      </section>
    </div>
  );
}

type CleanState = 'working' | 'clean' | 'original';

/**
 * Phát video đã tạo. Ngay khi tải xong, tự xóa logo sao Gemini trên trình duyệt.
 * Trong lúc xử lý vẫn phát bản gốc. Nếu không thấy logo hoặc trình duyệt không hỗ trợ, giữ nguyên bản gốc.
 */
function CleanedVideo({ name, src }: { name: string; src: string }) {
  const [state, setState] = useState<CleanState>('working');
  const [progress, setProgress] = useState(0);
  const [cleanUrl, setCleanUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!supportsVideoRemoval()) {
      setState('original');
      return;
    }
    const ac = new AbortController();
    let objectUrl: string | null = null;
    setState('working');
    setProgress(0);

    (async () => {
      try {
        const res = await fetch(src, { signal: ac.signal });
        if (!res.ok) throw new Error('fetch failed');
        const blob = await res.blob();
        const file = new File([blob], name, { type: blob.type || 'video/mp4' });
        const result = await removeGeminiWatermarkFromVideo(file, {
          signal: ac.signal,
          onProgress: (p) => setProgress(p.progress),
        });
        if (ac.signal.aborted) return;
        if (result.status === 'removed') {
          objectUrl = URL.createObjectURL(result.blob);
          setCleanUrl(objectUrl);
          setState('clean');
        } else {
          setState('original');
        }
      } catch {
        if (!ac.signal.aborted) setState('original');
      }
    })();

    return () => {
      ac.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setCleanUrl(null);
    };
  }, [src, name]);

  const cleanName = name.replace(/\.[^.]+$/, '') + '_no-logo.mp4';
  const playSrc = state === 'clean' && cleanUrl ? cleanUrl : src;

  return (
    <div className="mt-3">
      <video controls preload="metadata" src={playSrc} className="max-h-[420px] w-full rounded-xl bg-black" />
      <p className="mt-2 text-xs text-[#94A3B8]">
        {state === 'working' && `Đang xóa logo Gemini… ${Math.round(progress * 100)}%`}
        {state === 'clean' && 'Đã xóa logo Gemini.'}
        {state === 'original' && 'Không thấy logo Gemini (hoặc trình duyệt không hỗ trợ), giữ nguyên video gốc.'}
      </p>
      <div className="mt-2 flex flex-wrap gap-4 text-xs">
        {state === 'clean' && cleanUrl && (
          <a className="font-semibold text-[#34D399] underline-offset-2 hover:underline" href={cleanUrl} download={cleanName}>
            Tải {cleanName}
          </a>
        )}
        <a className="font-semibold text-[#34D399] underline-offset-2 hover:underline" href={src} download={name}>
          Tải {name} (bản gốc)
        </a>
      </div>
    </div>
  );
}

function JobRow({ job }: { job: Job }) {
  const files = (job.result?.files ?? []).map(baseName);
  const st = JOB_STATUS[job.status];

  return (
    <li className="rounded-xl border border-[#26324D] bg-[#0A0F1A] p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
        <span className={`rounded-full px-2.5 py-0.5 font-semibold ${st.cls}`}>{st.label}</span>
        <span>
          {job.kind === 'video' ? 'Video' : 'Ảnh'} · {job.auto_confirm ? 'gửi thật' : 'kiểm tra'} ·{' '}
          {new Date(job.createdAt).toLocaleString('vi-VN')} · {job.id.slice(0, 8)}
        </span>
      </div>
      <p className="mt-2 break-words text-sm text-[#F8FAFC]">{job.prompt}</p>
      {job.status === 'failed' && job.error && (
        <p className="mt-2 text-sm text-[#FCA5A5]">[{job.error.code}] {job.error.message}</p>
      )}
      {job.status === 'completed' && job.result?.status === 'ready_for_confirmation' && (
        <p className="mt-2 text-xs text-[#94A3B8]">Đã chuẩn bị xong, CHƯA gửi. Bấm “Tạo thật” để gửi.</p>
      )}
      {files.map((name) =>
        /\.(mp4|webm)$/i.test(name) ? (
          <CleanedVideo key={name} name={name} src={fileUrl(name)} />
        ) : (
          <div key={name} className="mt-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img alt={name} src={fileUrl(name)} className="max-h-[420px] w-full rounded-xl bg-[#0B1220] object-contain" />
            <a className="mt-2 inline-block text-xs font-semibold text-[#34D399] underline-offset-2 hover:underline" href={fileUrl(name)} download={name}>
              Tải {name}
            </a>
          </div>
        ),
      )}
    </li>
  );
}
