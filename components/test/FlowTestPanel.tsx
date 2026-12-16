'use client';

import React, { useEffect, useState } from 'react';
import { removeGeminiWatermarkFromVideo, supportsVideoRemoval } from '@/lib/gemini-watermark/remove';

// Danh sách phải khớp với sonnestra-mcp (src/flow/labels.ts)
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

interface JobFile {
  name: string;
}

interface ProjectOption {
  key: string;
  name: string;
}

// Giới hạn phía trình duyệt. Bridge cũng kiểm tra lại.
const MAX_FILES = 4;
const MAX_FILE_MB = 200;

interface Job {
  id: string;
  kind: 'video' | 'image';
  status: 'running' | 'completed' | 'failed';
  createdAt: string;
  prompt: string;
  auto_confirm: boolean;
  result?: { status?: string; files?: string[] };
  error?: { code?: string; message?: string };
}

interface StatusBody {
  ok: boolean;
  connected?: boolean;
  logged_in?: boolean;
  running_tool?: string;
  jobs_in_flight?: unknown[];
  message?: string;
  code?: string;
}

const baseName = (p: string) => p.split(/[\\/]/).pop() ?? p;

export default function FlowTestPanel() {
  const [kind, setKind] = useState<'video' | 'image'>('video');
  const [prompt, setPrompt] = useState('');
  const [model, setModel] = useState('omni-flash');
  const [ratio, setRatio] = useState<'9:16' | '16:9'>('9:16');
  const [duration, setDuration] = useState<4 | 6 | 8 | 10>(8);
  const [count, setCount] = useState(1);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [projectKey, setProjectKey] = useState('');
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
      const res = await fetch('/api/test-flow/status', { cache: 'no-store' });
      setStatus((await res.json()) as StatusBody);
    } catch {
      setStatus({ ok: false, message: 'Không kết nối được /api/test-flow/status' });
    }
  }

  async function loadProjects() {
    try {
      const res = await fetch('/api/test-flow/projects', { cache: 'no-store' });
      const body = (await res.json()) as { ok: boolean; projects?: ProjectOption[] };
      if (body.ok && body.projects) setProjects(body.projects);
    } catch {
      /* để danh sách trống */
    }
  }

  // Tải một file lên VPS bằng link có chữ ký. Trả về tên file để gửi kèm yêu cầu.
  async function uploadOne(file: File): Promise<string> {
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    const ticketRes = await fetch('/api/test-flow/upload-ticket', {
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

  async function loadJobs() {
    try {
      const res = await fetch('/api/test-flow/jobs', { cache: 'no-store' });
      const body = (await res.json()) as { ok: boolean; jobs?: Job[] };
      if (body.ok && body.jobs) setJobs(body.jobs);
    } catch {
      /* giữ danh sách cũ */
    }
  }

  useEffect(() => {
    void loadStatus();
    void loadJobs();
    void loadProjects();
    const a = setInterval(() => void loadStatus(), 10000);
    const b = setInterval(() => void loadJobs(), 4000);
    return () => {
      clearInterval(a);
      clearInterval(b);
    };
  }, []);

  async function submit(autoConfirm: boolean) {
    if (autoConfirm && !window.confirm('Gửi thật sẽ tốn credit Google Flow. Tiếp tục?')) return;
    setBusy(true);
    setMessage({ text: files.length > 0 ? 'Đang tải asset lên VPS…' : autoConfirm ? 'Đang gửi…' : 'Đang chuẩn bị (không gửi)…', ok: true });
    try {
      const referenceIds: string[] = [];
      for (const file of files) referenceIds.push(await uploadOne(file));
      const payload =
        kind === 'video'
          ? { kind, prompt, model, ratio, duration, project_key: projectKey, reference_ids: referenceIds, auto_confirm: autoConfirm }
          : { kind, prompt, model, ratio, count, project_key: projectKey, reference_ids: referenceIds, auto_confirm: autoConfirm };
      const res = await fetch('/api/test-flow/generate', {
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

  const inputCls =
    'w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100';
  const labelCls = 'mb-1 mt-3 block text-xs font-medium text-zinc-600 dark:text-zinc-400';

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 text-zinc-900 dark:text-zinc-100">
      <h1 className="text-2xl font-semibold">Thử nghiệm Google Flow</h1>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        Trang nội bộ cho admin. Việc tạo video/ảnh chạy trên máy đang chạy sonnestra-mcp, và tốn credit Flow khi gửi thật.
      </p>

      <div className="mt-6 grid gap-4 md:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
          <h2 className="mb-2 text-base font-semibold">Yêu cầu mới</h2>

          <label className={labelCls} htmlFor="kind">Loại</label>
          <select id="kind" className={inputCls} value={kind} onChange={(e) => setKind(e.target.value as 'video' | 'image')}>
            <option value="video">Video</option>
            <option value="image">Ảnh</option>
          </select>

          <label className={labelCls} htmlFor="prompt">Mô tả cảnh</label>
          <textarea
            id="prompt"
            className={`${inputCls} min-h-[110px]`}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ví dụ: Một cô gái đi bộ trên bãi biển lúc hoàng hôn, ánh sáng vàng, quay chậm"
          />

          <div className="grid grid-cols-2 gap-3">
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

          <label className={labelCls} htmlFor="project">Project Flow</label>
          <select id="project" className={inputCls} value={projectKey} onChange={(e) => setProjectKey(e.target.value)}>
            <option value="">— Chọn project —</option>
            {projects.map((p) => (
              <option key={p.key} value={p.key}>{p.name}</option>
            ))}
          </select>
          {projects.length === 0 && <p className="mt-1 text-xs text-zinc-500">Chưa có project nào trên VPS.</p>}

          <label className={labelCls} htmlFor="assets">Asset tham chiếu (ảnh hoặc video, tối đa {MAX_FILES})</label>
          <input
            id="assets"
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp,video/mp4,video/webm,video/quicktime"
            className="block w-full text-sm"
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
            <ul className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">
              {files.map((f) => (
                <li key={f.name + f.size}>{f.name} · {(f.size / 1024 / 1024).toFixed(1)} MB</li>
              ))}
            </ul>
          )}
          <p className="mt-1 text-xs text-zinc-500">Chrome trên VPS phải đã đăng nhập Google Flow.</p>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy || !prompt.trim() || !projectKey}
              onClick={() => void submit(false)}
              className="rounded-lg border border-zinc-300 px-4 py-2 text-sm disabled:opacity-50 dark:border-zinc-700"
            >
              Kiểm tra trước (0 credit)
            </button>
            <button
              type="button"
              disabled={busy || !prompt.trim() || !projectKey}
              onClick={() => void submit(true)}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm text-white disabled:opacity-50"
            >
              Tạo thật (tốn credit)
            </button>
          </div>
          {message && (
            <p className={`mt-3 text-sm ${message.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`} role="status">
              {message.text}
            </p>
          )}
        </section>

        <aside className="rounded-xl border border-zinc-200 bg-white p-4 text-sm dark:border-zinc-800 dark:bg-zinc-950">
          <h2 className="mb-2 text-base font-semibold">Trạng thái sonnestra-mcp</h2>
          {!status && <p className="text-zinc-500">Đang kiểm tra…</p>}
          {status && !status.ok && (
            <p className="text-red-600 dark:text-red-400">{status.message ?? status.code ?? 'Không có phản hồi'}</p>
          )}
          {status?.ok && (
            <ul className="space-y-1">
              <li>Trình duyệt: {status.connected ? 'đã kết nối' : 'chưa kết nối (sẽ tự mở Chrome khi cần)'}</li>
              <li>Đăng nhập Flow: {status.logged_in ? 'có' : 'chưa / không rõ'}</li>
              <li>Tool đang chạy: {status.running_tool ?? 'không'}</li>
            </ul>
          )}
        </aside>
      </div>

      <section className="mt-6 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="mb-3 text-base font-semibold">Yêu cầu gần đây</h2>
        {jobs.length === 0 && <p className="text-sm text-zinc-500">Chưa có yêu cầu nào.</p>}
        <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
          {jobs.map((job) => (
            <JobRow key={job.id} job={job} />
          ))}
        </ul>
      </section>
    </main>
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
    <div className="mt-2">
      <video controls preload="metadata" src={playSrc} className="max-h-[420px] w-full rounded-lg bg-black" />
      <p className="mt-1 text-xs text-zinc-500">
        {state === 'working' && `Đang xóa logo Gemini... ${Math.round(progress * 100)}%`}
        {state === 'clean' && 'Đã xóa logo Gemini.'}
        {state === 'original' && 'Không thấy logo Gemini (hoặc trình duyệt không hỗ trợ), giữ nguyên video gốc.'}
      </p>
      <div className="mt-1 flex flex-wrap gap-3">
        {state === 'clean' && cleanUrl && (
          <a className="text-xs underline" href={cleanUrl} download={cleanName}>Tải {cleanName}</a>
        )}
        <a className="text-xs underline" href={src} download={name}>Tải {name} (bản gốc)</a>
      </div>
    </div>
  );
}

function JobRow({ job }: { job: Job }) {
  const files: JobFile[] = (job.result?.files ?? []).map((f) => ({ name: baseName(f) }));
  const statusLabel = { running: 'đang chạy', completed: 'xong', failed: 'lỗi' }[job.status];
  const statusCls = {
    running: 'text-amber-600 dark:text-amber-400',
    completed: 'text-emerald-600 dark:text-emerald-400',
    failed: 'text-red-600 dark:text-red-400',
  }[job.status];

  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
        <span className={`font-medium ${statusCls}`}>{statusLabel}</span>
        <span>· {job.kind} · {job.auto_confirm ? 'gửi thật' : 'kiểm tra'} · {new Date(job.createdAt).toLocaleString('vi-VN')} · {job.id.slice(0, 8)}</span>
      </div>
      <p className="mt-1 break-words text-sm">{job.prompt}</p>
      {job.status === 'failed' && job.error && (
        <p className="mt-1 text-sm text-red-600 dark:text-red-400">[{job.error.code}] {job.error.message}</p>
      )}
      {job.status === 'completed' && job.result?.status === 'ready_for_confirmation' && (
        <p className="mt-1 text-xs text-zinc-500">Đã chuẩn bị xong, CHƯA gửi. Bấm “Tạo thật” để gửi.</p>
      )}
      {files.map((f) =>
        /\.(mp4|webm)$/i.test(f.name) ? (
          <CleanedVideo key={f.name} name={f.name} src={`/api/test-flow/files/${encodeURIComponent(f.name)}`} />
        ) : (
          <div key={f.name} className="mt-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img alt={f.name} src={`/api/test-flow/files/${encodeURIComponent(f.name)}`} className="max-h-[420px] w-full rounded-lg object-contain" />
            <a className="text-xs underline" href={`/api/test-flow/files/${encodeURIComponent(f.name)}`} download={f.name}>Tải {f.name}</a>
          </div>
        ),
      )}
    </li>
  );
}
