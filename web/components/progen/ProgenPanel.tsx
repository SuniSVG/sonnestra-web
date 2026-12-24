'use client';

import React, { useEffect, useState } from 'react';
import { estimateCredit } from '@/lib/progen/credit';
import { VIDEO_MODELS } from '@/lib/progen/models';

const IMAGE_MODELS: Record<string, string> = {
  'nano-banana-pro': 'Nano Banana Pro',
  'nano-banana-2': 'Nano Banana 2.1',
  'nano-banana-2-lite': 'Nano Banana 2 Lite',
};

// Giới hạn phía trình duyệt. Máy chủ cũng kiểm tra lại.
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
  /** Khách nhận danh sách tên file trực tiếp; admin nhận trong result. */
  files?: string[];
  result?: { status?: string; files?: string[] };
  error?: { code?: string; message?: string };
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

export default function ProgenPanel({ isAdmin = false }: { isAdmin?: boolean }) {
  const [kind, setKind] = useState<'video' | 'image'>('video');
  const [prompt, setPrompt] = useState('');
  const [model, setModel] = useState('omni-flash');
  const [ratio, setRatio] = useState<'9:16' | '16:9'>('9:16');
  const [duration, setDuration] = useState<4 | 6 | 8 | 10>(8);
  const [count, setCount] = useState(1);
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<{ key: string; url: string; isVideo: boolean }[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);

  // Khách chỉ tạo video. Ảnh là tính năng riêng của admin.
  const effectiveKind = isAdmin ? kind : 'video';
  const models = effectiveKind === 'video' ? VIDEO_MODELS : IMAGE_MODELS;
  // Chi phí chỉ hiển thị để tham khảo. Máy chủ mới là nơi quyết định trừ credit.
  const creditCost = effectiveKind === 'video' ? estimateCredit(model, duration) : null;

  // Ảnh/video xem trước cho các file đã chọn. Giải phóng object URL khi đổi file hoặc rời trang.
  useEffect(() => {
    const next = files.map((f) => ({
      key: f.name + f.size,
      url: URL.createObjectURL(f),
      isVideo: f.type.startsWith('video/'),
    }));
    setPreviews(next);
    return () => {
      next.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [files]);

  useEffect(() => {
    setModel(effectiveKind === 'video' ? 'omni-flash' : 'nano-banana-pro');
    setRatio('9:16');
  }, [effectiveKind]);

  async function loadJobs() {
    try {
      const res = await fetch('/api/progen/jobs', { cache: 'no-store' });
      const body = (await res.json()) as { ok: boolean; jobs?: Job[] };
      if (body.ok && body.jobs) setJobs(body.jobs);
    } catch {
      /* giữ danh sách cũ */
    }
  }

  // Tải danh sách việc một lần khi mở trang.
  useEffect(() => {
    void loadJobs();
  }, []);

  // Chỉ hỏi lại khi còn việc chờ/đang chạy, và không hỏi khi tab đang ẩn.
  const hasActiveJob = jobs.some((j) => j.status === 'queued' || j.status === 'running');
  useEffect(() => {
    if (!hasActiveJob) return;
    const b = setInterval(() => {
      if (document.visibilityState === 'visible') void loadJobs();
    }, 4000);
    return () => clearInterval(b);
  }, [hasActiveJob]);

  // Tải một file lên bằng link có chữ ký. Trả về tên file để gửi kèm yêu cầu.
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
    setBusy(true);
    setMessage({
      text: files.length > 0 ? 'Đang tải asset lên…' : autoConfirm ? 'Đang gửi…' : 'Đang chuẩn bị (không gửi)…',
      ok: true,
    });
    try {
      const referenceIds: string[] = [];
      for (const file of files) referenceIds.push(await uploadOne(file));
      const payload =
        effectiveKind === 'video'
          ? { kind: 'video', prompt, model, ratio, duration, reference_ids: referenceIds, auto_confirm: autoConfirm }
          : { kind: 'image', prompt, model, ratio, count, reference_ids: referenceIds, auto_confirm: autoConfirm };
      const res = await fetch('/api/progen/generate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const body = (await res.json()) as { ok: boolean; job_id?: string; message?: string; code?: string };
      if (res.ok && body.ok) {
        setMessage({
          text: isAdmin
            ? `Đã nhận yêu cầu ${body.job_id?.slice(0, 8)}. Theo dõi bên dưới.`
            : 'Đã nhận yêu cầu. Video sẽ hiện bên dưới khi xong.',
          ok: true,
        });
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

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <header>
        {isAdmin && (
          <span className="inline-flex rounded-full border border-[#FF9F1C]/20 bg-[#FF9F1C]/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-[#FF9F1C]">
            Chỉ admin
          </span>
        )}
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#F8FAFC] sm:text-3xl">Artes 1.0</h1>
        <p className="mt-2 max-w-2xl text-sm text-[#CBD5E1] sm:text-base">
          {isAdmin
            ? 'Tạo video hoặc ảnh bằng Artes 1.0. Hệ thống tự xoay vòng giữa các project, bạn không cần chọn. Gửi thật sẽ tốn credit.'
            : 'Tạo video bằng Artes 1.0 từ mô tả cảnh. Mỗi video trừ credit theo thời lượng. Nếu yêu cầu lỗi, credit được hoàn lại.'}
        </p>
      </header>

      <div className="mt-6">
        <section className={cardCls}>
          <h2 className="text-base font-semibold text-[#F8FAFC]">Yêu cầu mới</h2>

          {isAdmin && (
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
          )}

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
            {effectiveKind === 'video' ? (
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
                  <option value={10}>10</option>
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
            {previews.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {previews.map((p) => (
                  <div key={p.key} className="overflow-hidden rounded-lg border border-[#26324D] bg-[#0A0F1A]">
                    {p.isVideo ? (
                      <video src={p.url} muted playsInline controls preload="metadata" className="h-32 w-full object-cover" />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.url} alt="" className="h-32 w-full object-cover" />
                    )}
                  </div>
                ))}
              </div>
            )}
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
            {isAdmin && (
              <button type="button" disabled={busy || !prompt.trim()} onClick={() => void submit(false)} className={secondaryBtn}>
                Kiểm tra trước (0 credit)
              </button>
            )}
            <button type="button" disabled={busy || !prompt.trim()} onClick={() => void submit(true)} className={primaryBtn}>
              {creditCost !== null ? `Tạo video (tốn ${creditCost} credit)` : 'Tạo thật (tốn credit)'}
            </button>
          </div>
          {message && (
            <p className={`mt-3 text-sm ${message.ok ? 'text-[#6EE7B7]' : 'text-[#FCA5A5]'}`} role="status">
              {message.text}
            </p>
          )}
        </section>
      </div>

      <section className={`${cardCls} mt-4`}>
        <h2 className="text-base font-semibold text-[#F8FAFC]">Yêu cầu gần đây</h2>
        {jobs.length === 0 && <p className="mt-3 text-sm text-[#94A3B8]">Chưa có yêu cầu nào.</p>}
        <ul className="mt-3 space-y-3">
          {jobs.map((job) => (
            <JobRow key={job.id} job={job} isAdmin={isAdmin} />
          ))}
        </ul>
      </section>
    </div>
  );
}

/** Phát video đã tạo và cho tải về. */
function VideoPreview({ name, src }: { name: string; src: string }) {
  return (
    <div className="mt-3">
      <video controls preload="metadata" src={src} className="max-h-[420px] w-full rounded-xl bg-black" />
      <div className="mt-2 flex flex-wrap gap-4 text-xs">
        <a className="font-semibold text-[#34D399] underline-offset-2 hover:underline" href={src} download={name}>
          Tải {name}
        </a>
      </div>
    </div>
  );
}

function JobRow({ job, isAdmin }: { job: Job; isAdmin: boolean }) {
  const files = (job.files ?? job.result?.files ?? []).map(baseName);
  const st = JOB_STATUS[job.status];

  return (
    <li className="rounded-xl border border-[#26324D] bg-[#0A0F1A] p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
        <span className={`rounded-full px-2.5 py-0.5 font-semibold ${st.cls}`}>{st.label}</span>
        <span>
          {job.kind === 'video' ? 'Video' : 'Ảnh'}
          {isAdmin && ` · ${job.auto_confirm ? 'gửi thật' : 'kiểm tra'}`} ·{' '}
          {new Date(job.createdAt).toLocaleString('vi-VN')}
          {isAdmin && ` · ${job.id.slice(0, 8)}`}
        </span>
      </div>
      <p className="mt-2 break-words text-sm text-[#F8FAFC]">{job.prompt}</p>
      {job.status === 'failed' && job.error && (
        <p className="mt-2 text-sm text-[#FCA5A5]">
          {isAdmin && job.error.code ? `[${job.error.code}] ` : ''}
          {job.error.message}
        </p>
      )}
      {isAdmin && job.status === 'completed' && job.result?.status === 'ready_for_confirmation' && (
        <p className="mt-2 text-xs text-[#94A3B8]">Đã chuẩn bị xong, CHƯA gửi. Bấm “Tạo thật” để gửi.</p>
      )}
      {files.map((name) =>
        /\.(mp4|webm|mov)$/i.test(name) ? (
          <VideoPreview key={name} name={name} src={fileUrl(name)} />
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
