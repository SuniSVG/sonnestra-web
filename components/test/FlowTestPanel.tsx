'use client';

import React, { useEffect, useState } from 'react';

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
  const [projectUrl, setProjectUrl] = useState('');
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
    setMessage({ text: autoConfirm ? 'Đang gửi…' : 'Đang chuẩn bị (không gửi)…', ok: true });
    const payload =
      kind === 'video'
        ? { kind, prompt, model, ratio, duration, project_url: projectUrl, auto_confirm: autoConfirm }
        : { kind, prompt, model, ratio, count, project_url: projectUrl, auto_confirm: autoConfirm };
    try {
      const res = await fetch('/api/test-flow/generate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const body = (await res.json()) as { ok: boolean; job_id?: string; message?: string; code?: string };
      if (res.ok && body.ok) {
        setMessage({ text: `Đã nhận yêu cầu ${body.job_id?.slice(0, 8)}. Theo dõi bên dưới.`, ok: true });
        void loadJobs();
      } else {
        setMessage({ text: `Lỗi: ${body.message ?? body.code ?? res.status}`, ok: false });
      }
    } catch (err) {
      setMessage({ text: `Lỗi mạng: ${err instanceof Error ? err.message : String(err)}`, ok: false });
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

          <label className={labelCls} htmlFor="project">Link project Flow</label>
          <input
            id="project"
            className={inputCls}
            value={projectUrl}
            onChange={(e) => setProjectUrl(e.target.value)}
            placeholder="https://labs.google/fx/tools/flow/project/..."
          />
          <p className="mt-1 text-xs text-zinc-500">Chrome trên máy chạy sonnestra-mcp phải đã đăng nhập Google Flow.</p>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy || !prompt.trim() || !projectUrl.trim()}
              onClick={() => void submit(false)}
              className="rounded-lg border border-zinc-300 px-4 py-2 text-sm disabled:opacity-50 dark:border-zinc-700"
            >
              Kiểm tra trước (0 credit)
            </button>
            <button
              type="button"
              disabled={busy || !prompt.trim() || !projectUrl.trim()}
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
          <div key={f.name} className="mt-2">
            <video controls preload="metadata" src={`/api/test-flow/files/${encodeURIComponent(f.name)}`} className="max-h-[420px] w-full rounded-lg bg-black" />
            <a className="text-xs underline" href={`/api/test-flow/files/${encodeURIComponent(f.name)}`} download={f.name}>Tải {f.name}</a>
          </div>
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
