'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { RefreshCw, Trash2, Upload } from 'lucide-react';
import { pick } from '@/lib/i18n/pick';

interface FilmFile {
  file: string;
  bytes: number;
  modifiedAt: string;
}

type Feedback = { type: 'success' | 'error'; text: string };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NODE_RE = /^[a-z0-9][a-z0-9-]{0,23}$/;
const MAX_BYTES = 300 * 1024 * 1024;

async function sha256Hex(file: File): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Gửi thẳng file lên VPS bằng XHR để có tiến trình. Trả về mã HTTP và phần JSON (nếu có). */
function uploadToVps(
  url: string,
  ticket: string,
  file: File,
  onProgress: (fraction: number) => void,
): Promise<{ status: number; body: Record<string, unknown> | null }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.setRequestHeader('x-sonnestra-upload-ticket', ticket);
    xhr.setRequestHeader('content-type', 'video/mp4');
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => {
      let body: Record<string, unknown> | null = null;
      try {
        body = JSON.parse(xhr.responseText) as Record<string, unknown>;
      } catch {
        body = null;
      }
      resolve({ status: xhr.status, body });
    };
    xhr.onerror = () => reject(new Error('network'));
    xhr.send(file);
  });
}

export default function FilmUploadPanel() {
  const locale = useLocale();
  const en = locale !== 'vi';
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));

  const [jobId, setJobId] = useState('');
  const [nodeId, setNodeId] = useState('video-1');
  const [index, setIndex] = useState(1);
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [files, setFiles] = useState<FilmFile[] | null>(null);
  const [listLoading, setListLoading] = useState(false);
  const [deletingFile, setDeletingFile] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [metaSaving, setMetaSaving] = useState(false);
  const [pendingJobs, setPendingJobs] = useState<{ id: string; createdAt: string; status: string }[] | null>(null);

  const errorText = (code: string | undefined, fallback: string) => {
    const map: Record<string, string> = {
      FILM_NOT_REQUESTED: v('Job này chưa có yêu cầu dựng phim đang chờ hoặc đang chạy.', 'This job has no pending or running film request.'),
      EXISTS: v('Đã có file cho vị trí này. Không ghi đè. Hãy chọn số thứ tự khác.', 'A file already exists at this position. Overwrite is not allowed.'),
      TICKET_EXPIRED: v('Vé tải lên đã hết hạn. Hãy thử lại.', 'The upload ticket expired. Please try again.'),
      TICKET_INVALID: v('Vé tải lên không hợp lệ. Hãy thử lại.', 'The upload ticket is invalid. Please try again.'),
      TICKET_MISMATCH: v('Vé không khớp vị trí file.', 'The ticket does not match the file position.'),
      TICKET_TOO_LARGE: v('File vượt quá 300 MB.', 'File exceeds 300 MB.'),
      SHA_MISMATCH: v('File bị hỏng khi tải lên. Hãy thử lại.', 'The file was corrupted during upload. Please try again.'),
      NOT_MP4: v('File không phải MP4 hợp lệ.', 'The file is not a valid MP4.'),
      SIZE_MISMATCH: v('Kích thước file không khớp. Hãy thử lại.', 'File size does not match. Please try again.'),
      NOT_FOUND: v('File không còn trên VPS hoặc job đã dựng xong, không xóa được.', 'The file is gone or the job has finished, so it cannot be deleted.'),
    };
    return (code && map[code]) || fallback;
  };

  const loadList = useCallback(async (id: string) => {
    if (!UUID_RE.test(id)) return;
    setListLoading(true);
    try {
      const res = await fetch(`/api/admin/films?jobId=${encodeURIComponent(id)}`, { cache: 'no-store' });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setFeedback({ type: 'error', text: body?.error?.message ?? v('Không tải được danh sách.', 'Could not load the list.') });
        return;
      }
      setFiles(body.files ?? []);
      const metaRes = await fetch(`/api/admin/films/meta?jobId=${encodeURIComponent(id)}`, { cache: 'no-store' });
      const metaBody = await metaRes.json().catch(() => null);
      if (metaRes.ok) {
        setTitle(metaBody?.meta?.title ?? '');
        setDescription(metaBody?.meta?.description ?? '');
      }
    } catch {
      setFeedback({ type: 'error', text: v('Lỗi kết nối máy chủ.', 'Server connection error.') });
    } finally {
      setListLoading(false);
    }
  }, [en]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadPending = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/films/pending', { cache: 'no-store' });
      const body = await res.json().catch(() => null);
      const list: { id: string; createdAt: string; status: string }[] =
        res.ok && Array.isArray(body?.jobs) ? body.jobs : [];
      setPendingJobs(list);
      setJobId((current) => {
        if (list.some((j) => j.id === current)) return current;
        return list.length === 1 ? list[0].id : '';
      });
    } catch {
      setPendingJobs([]);
    }
  }, []);

  useEffect(() => {
    loadPending();
  }, [loadPending]);

  useEffect(() => {
    if (UUID_RE.test(jobId)) loadList(jobId);
    else setFiles(null);
  }, [jobId, loadList]);

  const handleDelete = async (name: string) => {
    const ok = window.confirm(
      v(`Xóa file ${name}? Thao tác này không hoàn tác được.`, `Delete ${name}? This cannot be undone.`),
    );
    if (!ok) return;
    setFeedback(null);
    setDeletingFile(name);
    try {
      const res = await fetch(
        `/api/admin/films?jobId=${encodeURIComponent(jobId)}&file=${encodeURIComponent(name)}`,
        { method: 'DELETE', cache: 'no-store' },
      );
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        const text = errorText(body?.error?.code, body?.error?.message ?? v('Không xóa được file.', 'Could not delete the file.'));
        setFeedback({ type: 'error', text });
        return;
      }
      setFeedback({ type: 'success', text: v(`Đã xóa ${name}.`, `Deleted ${name}.`) });
      await loadList(jobId);
    } catch {
      setFeedback({ type: 'error', text: v('Lỗi kết nối máy chủ.', 'Server connection error.') });
    } finally {
      setDeletingFile(null);
    }
  };

  const handleSaveMeta = async () => {
    setFeedback(null);
    if (!UUID_RE.test(jobId)) {
      setFeedback({ type: 'error', text: v('Mã job không hợp lệ.', 'Invalid job ID.') });
      return;
    }
    setMetaSaving(true);
    try {
      const res = await fetch('/api/admin/films/meta', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId, title, description }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setFeedback({ type: 'error', text: body?.error?.message ?? v('Không lưu được thông tin phim.', 'Could not save film details.') });
        return;
      }
      setFeedback({ type: 'success', text: v('Đã lưu tên và mô tả phim.', 'Film name and description saved.') });
    } catch {
      setFeedback({ type: 'error', text: v('Lỗi kết nối máy chủ.', 'Server connection error.') });
    } finally {
      setMetaSaving(false);
    }
  };

  const handleUpload = async () => {
    setFeedback(null);
    if (!UUID_RE.test(jobId)) {
      setFeedback({ type: 'error', text: v('Mã job không hợp lệ.', 'Invalid job ID.') });
      return;
    }
    if (!NODE_RE.test(nodeId)) {
      setFeedback({ type: 'error', text: v('Mã node chỉ gồm chữ thường, số và dấu gạch ngang.', 'Node ID: lowercase letters, digits and hyphens only.') });
      return;
    }
    if (!file) {
      setFeedback({ type: 'error', text: v('Chọn một file MP4.', 'Choose an MP4 file.') });
      return;
    }
    if (file.size === 0 || file.size > MAX_BYTES) {
      setFeedback({ type: 'error', text: v('File phải có dung lượng từ 1 byte đến 300 MB.', 'File must be between 1 byte and 300 MB.') });
      return;
    }
    if (file.type !== 'video/mp4' && !file.name.toLowerCase().endsWith('.mp4')) {
      setFeedback({ type: 'error', text: v('Chỉ nhận file .mp4.', 'Only .mp4 files are accepted.') });
      return;
    }

    setBusy(true);
    setProgress(0);
    try {
      const sha256 = await sha256Hex(file);
      const ticketRes = await fetch('/api/admin/films/ticket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId, nodeId, index, sha256, size: file.size }),
      });
      const ticketBody = await ticketRes.json().catch(() => null);
      if (!ticketRes.ok) {
        setFeedback({ type: 'error', text: errorText(ticketBody?.error?.code, ticketBody?.error?.message ?? v('Không cấp được vé tải lên.', 'Could not issue an upload ticket.')) });
        return;
      }

      const { status, body } = await uploadToVps(ticketBody.uploadUrl, ticketBody.ticket, file, setProgress);
      if (status === 201) {
        setFeedback({ type: 'success', text: v(`Đã tải lên ${String(body?.file ?? '')}.`, `Uploaded ${String(body?.file ?? '')}.`) });
        setFile(null);
        await loadList(jobId);
      } else {
        const code = typeof body?.error === 'string' ? body.error : undefined;
        setFeedback({ type: 'error', text: errorText(code, v(`Tải lên thất bại (mã ${status}).`, `Upload failed (status ${status}).`)) });
      }
    } catch {
      setFeedback({ type: 'error', text: v('Lỗi kết nối khi tải lên. Hãy thử lại.', 'Connection error during upload. Please try again.') });
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  const inputClass =
    'w-full rounded-xl bg-[#0B1220] border border-[#1E293B] px-3 py-2 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#FF9F1C]';

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-[#121B2E] border border-[#1E293B] p-5 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[#F8FAFC]">{v('Thông tin phim', 'Film details')}</h2>
          <p className="text-xs text-[#94A3B8] mt-1">
            {v('Tên và mô tả đầy đủ của phim cho job này. Lưu lại trước hoặc sau khi tải file đều được.', 'Full name and description for this job. Save before or after uploading files.')}
          </p>
        </div>

        <label className="block">
          <span className="text-xs text-[#94A3B8]">{v('Tên phim', 'Film name')}</span>
          <input
            className={inputClass}
            value={title}
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={v('Ví dụ: Bộ sưu tập thu đông 2026', 'e.g. Autumn-winter 2026 collection')}
            disabled={metaSaving}
          />
        </label>

        <label className="block">
          <span className="text-xs text-[#94A3B8] flex justify-between">
            <span>{v('Mô tả', 'Description')}</span>
            <span>{description.length}/2000</span>
          </span>
          <textarea
            className={`${inputClass} min-h-[140px] resize-y`}
            value={description}
            maxLength={2000}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={v('Mô tả nội dung, bối cảnh, nhân vật, thông điệp của phim…', 'Describe the content, setting, characters and message…')}
            disabled={metaSaving}
          />
        </label>

        <div className="flex items-center gap-3">
          <button
            onClick={handleSaveMeta}
            disabled={metaSaving || !UUID_RE.test(jobId) || title.trim().length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1E293B] px-4 py-2 text-sm font-semibold text-[#F8FAFC] disabled:opacity-50"
          >
            {metaSaving ? v('Đang lưu…', 'Saving…') : v('Lưu tên và mô tả', 'Save name and description')}
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-[#121B2E] border border-[#1E293B] p-5 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[#F8FAFC]">{v('Tải lên file phim', 'Upload film file')}</h2>
          <p className="text-xs text-[#94A3B8] mt-1">
            {v(
              'Chỉ nhận cho job lookbook đang chờ hoặc đang dựng phim. File có sẵn sẽ không bị ghi đè.',
              'Only for lookbook jobs with a pending or running film. Existing files are never overwritten.',
            )}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <label className="sm:col-span-3 block">
            <span className="text-xs text-[#94A3B8] flex justify-between">
              <span>{v('Job đang chờ dựng phim', 'Job waiting for film')}</span>
              <button type="button" onClick={loadPending} disabled={busy} className="text-[#FF9F1C] hover:underline disabled:opacity-50">
                {v('Làm mới danh sách', 'Refresh list')}
              </button>
            </span>
            <select
              className={inputClass}
              value={jobId}
              onChange={(e) => setJobId(e.target.value)}
              disabled={busy || !pendingJobs || pendingJobs.length === 0}
            >
              <option value="">
                {pendingJobs === null
                  ? v('Đang tải…', 'Loading…')
                  : pendingJobs.length === 0
                    ? v('Không có job nào đang chờ dựng phim', 'No job is waiting for a film')
                    : v('Chọn job', 'Choose a job')}
              </option>
              {pendingJobs?.map((j) => (
                <option key={j.id} value={j.id}>
                  {new Date(j.createdAt).toLocaleString(pick(locale, { en: 'en-US', vi: 'vi-VN' }))} · {j.status === 'running' ? v('đang dựng', 'running') : v('chờ dựng', 'queued')} · {j.id.slice(0, 8)}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs text-[#94A3B8]">{v('Mã node', 'Node ID')}</span>
            <input className={inputClass} value={nodeId} onChange={(e) => setNodeId(e.target.value.trim())} disabled={busy} />
          </label>
          <label className="block">
            <span className="text-xs text-[#94A3B8]">{v('Số thứ tự', 'Index')}</span>
            <select className={inputClass} value={index} onChange={(e) => setIndex(Number(e.target.value))} disabled={busy}>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs text-[#94A3B8]">{v('File MP4', 'MP4 file')}</span>
            <input
              type="file"
              accept="video/mp4,.mp4"
              className="block w-full text-xs text-[#94A3B8] file:mr-3 file:rounded-lg file:border-0 file:bg-[#1E293B] file:px-3 file:py-2 file:text-[#F8FAFC]"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              disabled={busy}
            />
          </label>
        </div>

        {file && (
          <p className="text-xs text-[#94A3B8]">
            {file.name} · {(file.size / (1024 * 1024)).toFixed(1)} MB
          </p>
        )}

        {progress !== null && (
          <div className="h-2 w-full rounded-full bg-[#1E293B] overflow-hidden" role="progressbar" aria-valuenow={Math.round(progress * 100)}>
            <div className="h-full bg-[#FF9F1C] transition-all" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
        )}

        <div className="flex items-center gap-3">
          <button
            onClick={handleUpload}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl bg-[#FF9F1C] px-4 py-2 text-sm font-semibold text-[#0B1220] disabled:opacity-50"
          >
            <Upload className="w-4 h-4" />
            {busy ? v('Đang tải lên…', 'Uploading…') : v('Tải lên', 'Upload')}
          </button>
        </div>

        {feedback && (
          <p className={`text-sm ${feedback.type === 'success' ? 'text-emerald-400' : 'text-red-400'}`} role="status">
            {feedback.text}
          </p>
        )}
      </div>

      <div className="rounded-2xl bg-[#121B2E] border border-[#1E293B] p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-[#F8FAFC]">{v('File đã có của job', 'Files for this job')}</h3>
          <button
            onClick={() => loadList(jobId)}
            disabled={!UUID_RE.test(jobId) || listLoading}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1E293B] px-3 py-2 text-xs text-[#F8FAFC] disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${listLoading ? 'animate-spin' : ''}`} />
            {v('Làm mới', 'Refresh')}
          </button>
        </div>

        {files === null ? (
          <p className="text-sm text-[#94A3B8]">{v('Nhập mã job rồi bấm Làm mới.', 'Enter a job ID, then press Refresh.')}</p>
        ) : files.length === 0 ? (
          <p className="text-sm text-[#94A3B8]">{v('Chưa có file nào.', 'No files yet.')}</p>
        ) : (
          <ul className="divide-y divide-[#1E293B]">
            {files.map((f) => (
              <li key={f.file} className="py-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="text-[#F8FAFC] break-all">{f.file}</span>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-[#94A3B8]">
                    {(f.bytes / (1024 * 1024)).toFixed(1)} MB · {new Date(f.modifiedAt).toLocaleString(pick(locale, { en: 'en-US', vi: 'vi-VN' }))}
                  </span>
                  <button
                    onClick={() => handleDelete(f.file)}
                    disabled={busy || deletingFile !== null}
                    aria-label={v(`Xóa ${f.file}`, `Delete ${f.file}`)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 px-2.5 py-1.5 text-xs text-red-400 hover:bg-red-500/10 disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {deletingFile === f.file ? v('Đang xóa…', 'Deleting…') : v('Xóa', 'Delete')}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
