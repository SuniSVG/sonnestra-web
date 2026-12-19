'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { Upload } from 'lucide-react';
import { sha256OfBlob } from '@/lib/sha256-stream';
import { capturePoster, uploadPoster, PosterCorsError, type PosterResult } from '@/lib/public-videos/poster';
import { pick } from '@/lib/i18n/pick';

type Feedback = { type: 'success' | 'error'; text: string };

const MAX_BYTES = 2 * 1024 * 1024 * 1024;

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

/** Đăng video công khai (tab /videos). Không gắn với job nào. */
export default function PublicVideoUploadPanel() {
  const locale = useLocale();
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [progress, setProgress] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [backfillKey, setBackfillKey] = useState(0);

  const handleUpload = async () => {
    setFeedback(null);
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setFeedback({ type: 'error', text: v('Nhập tên video.', 'Enter a video name.') });
      return;
    }
    if (cleanTitle.length > 200 || description.trim().length > 2000) {
      setFeedback({ type: 'error', text: v('Tên tối đa 200 ký tự, mô tả tối đa 2000 ký tự.', 'Name up to 200 characters, description up to 2000.') });
      return;
    }
    if (!file) {
      setFeedback({ type: 'error', text: v('Chọn một file MP4.', 'Choose an MP4 file.') });
      return;
    }
    if (file.size === 0 || file.size > MAX_BYTES) {
      setFeedback({ type: 'error', text: v('File phải có dung lượng từ 1 byte đến 2 GB.', 'File must be between 1 byte and 2 GB.') });
      return;
    }
    if (file.type !== 'video/mp4' && !file.name.toLowerCase().endsWith('.mp4')) {
      setFeedback({ type: 'error', text: v('Chỉ nhận file .mp4.', 'Only .mp4 files are accepted.') });
      return;
    }

    setBusy(true);
    setProgress(0);
    try {
      // Ảnh bìa và thời lượng lấy từ chính file, trước khi tải lên. Lỗi ở bước này không chặn việc đăng.
      let poster: PosterResult | null = null;
      try {
        poster = await capturePoster(file);
      } catch {
        poster = null;
      }

      const sha256 = await sha256OfBlob(file);
      const ticketRes = await fetch('/api/admin/public-videos/ticket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sha256, size: file.size }),
      });
      const ticketBody = await ticketRes.json().catch(() => null);
      if (!ticketRes.ok) {
        setFeedback({ type: 'error', text: ticketBody?.error?.message ?? v('Không cấp được vé tải lên.', 'Could not issue an upload ticket.') });
        return;
      }

      const { status, body } = await uploadToVps(ticketBody.uploadUrl, ticketBody.ticket, file, setProgress);
      if (status !== 201) {
        const code = typeof body?.error === 'string' ? body.error : '';
        setFeedback({ type: 'error', text: v(`Tải lên VPS thất bại (${code || status}).`, `Upload to VPS failed (${code || status}).`) });
        return;
      }

      const pubRes = await fetch('/api/admin/public-videos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: ticketBody.key,
          title: cleanTitle,
          description: description.trim(),
          durationSeconds: poster?.durationSeconds ?? null,
        }),
      });
      const pubBody = await pubRes.json().catch(() => null);
      if (!pubRes.ok) {
        setFeedback({
          type: 'error',
          text: v(
            `File đã lên VPS nhưng chưa đăng được: ${pubBody?.error?.message ?? 'lỗi không xác định'}. Mã file: ${ticketBody.key}`,
            `File uploaded to VPS but not published: ${pubBody?.error?.message ?? 'unknown error'}. File ID: ${ticketBody.key}`,
          ),
        });
        return;
      }

      const videoId: string | undefined = pubBody?.video?.id;
      const posterError = poster && videoId ? await uploadPoster(videoId, poster) : v('không đọc được khung hình', 'could not read a frame');
      setFeedback(
        posterError
          ? {
              type: 'success',
              text: v(
                `Đã đăng "${cleanTitle}", nhưng chưa có ảnh bìa (${posterError}). Google chỉ hiện video có ảnh bìa: dùng mục "Ảnh bìa cho video cũ" bên dưới.`,
                `Published "${cleanTitle}", but without a thumbnail (${posterError}). Google only shows videos with a thumbnail: use "Thumbnails for older videos" below.`,
              ),
            }
          : { type: 'success', text: v(`Đã đăng "${cleanTitle}" kèm ảnh bìa.`, `Published "${cleanTitle}" with a thumbnail.`) },
      );
      setBackfillKey((k) => k + 1);
      setTitle('');
      setDescription('');
      setFile(null);
      setFileInputKey((k) => k + 1);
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
    <div className="rounded-2xl bg-[#121B2E] border border-[#1E293B] p-5 space-y-4">
      <div>
        <h2 className="text-lg font-bold text-[#F8FAFC]">{v('Đăng video công khai', 'Publish a public video')}</h2>
        <p className="text-xs text-[#94A3B8] mt-1">
          {v(
            'Video sẽ hiện ngay ở tab Video công khai, ai cũng xem được. Không cần gắn với job nào.',
            'The video appears on the public videos tab right away and anyone can watch it. No job is needed.',
          )}
        </p>
      </div>

      <label className="block">
        <span className="text-xs text-[#94A3B8]">{v('Tên video', 'Video name')}</span>
        <input
          className={inputClass}
          value={title}
          maxLength={200}
          onChange={(e) => setTitle(e.target.value)}
          disabled={busy}
        />
      </label>

      <label className="block">
        <span className="text-xs text-[#94A3B8] flex justify-between">
          <span>{v('Mô tả', 'Description')}</span>
          <span>{description.length}/2000</span>
        </span>
        <textarea
          className={`${inputClass} min-h-[120px] resize-y`}
          value={description}
          maxLength={2000}
          onChange={(e) => setDescription(e.target.value)}
          disabled={busy}
        />
      </label>

      <label className="block">
        <span className="text-xs text-[#94A3B8]">{v('File MP4', 'MP4 file')}</span>
        <input
          key={fileInputKey}
          type="file"
          accept="video/mp4,.mp4"
          className="block w-full text-xs text-[#94A3B8] file:mr-3 file:rounded-lg file:border-0 file:bg-[#1E293B] file:px-3 file:py-2 file:text-[#F8FAFC]"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          disabled={busy}
        />
      </label>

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
          {busy ? v('Đang đăng…', 'Publishing…') : v('Tải lên và đăng', 'Upload and publish')}
        </button>
      </div>

      {feedback && (
        <p className={`text-sm ${feedback.type === 'success' ? 'text-emerald-400' : 'text-red-400'}`} role="status">
          {feedback.text}
        </p>
      )}

      <ThumbnailBackfill refreshKey={backfillKey} />
    </div>
  );
}

interface MissingThumb {
  id: string;
  title: string;
  url: string | null;
  durationSeconds: number | null;
}

/**
 * Tạo ảnh bìa cho video đã đăng trước khi có tính năng ảnh bìa. Đọc khung hình trực tiếp từ file trên VPS,
 * nên nginx phải trả Access-Control-Allow-Origin cho /public/ (xem CHANGELOG-video-seo.md).
 */
function ThumbnailBackfill({ refreshKey }: { refreshKey: number }) {
  const locale = useLocale();
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));
  const [items, setItems] = useState<MissingThumb[] | null>(null);
  const [running, setRunning] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const res = await fetch('/api/admin/public-videos', { cache: 'no-store' });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error?.message ?? `HTTP ${res.status}`);
      setItems(body.videos as MissingThumb[]);
    } catch (err: unknown) {
      setLoadError(err instanceof Error ? err.message : 'Error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  async function runAll() {
    if (!items || running) return;
    setRunning(true);
    setLog([]);
    for (const item of items) {
      if (!item.url) {
        setLog((l) => [...l, `✗ ${item.title}: ${v('chưa cấu hình MEDIA_BASE_URL', 'MEDIA_BASE_URL is not set')}`]);
        continue;
      }
      try {
        const poster = await capturePoster(item.url);
        const err = await uploadPoster(item.id, {
          blob: poster.blob,
          // Giữ thời lượng đã có nếu khung đọc được không có thời lượng
          durationSeconds: poster.durationSeconds ?? item.durationSeconds,
        });
        setLog((l) => [...l, err ? `✗ ${item.title}: ${err}` : `✓ ${item.title}`]);
      } catch (err: unknown) {
        if (err instanceof PosterCorsError) {
          setLog((l) => [
            ...l,
            `✗ ${v('Dừng lại: VPS chưa bật CORS cho /public/. Thêm header Access-Control-Allow-Origin rồi thử lại.', 'Stopped: CORS is not enabled for /public/ on the VPS. Add the Access-Control-Allow-Origin header and try again.')}`,
          ]);
          break;
        }
        setLog((l) => [...l, `✗ ${item.title}: ${err instanceof Error ? err.message : 'Error'}`]);
      }
    }
    setRunning(false);
    void load();
  }

  return (
    <div className="mt-2 border-t border-[#1E293B] pt-4 space-y-3">
      <div>
        <h3 className="text-sm font-bold text-[#F8FAFC]">{v('Ảnh bìa cho video cũ', 'Thumbnails for older videos')}</h3>
        <p className="text-xs text-[#94A3B8] mt-1">
          {v(
            'Google chỉ đưa video vào kết quả tìm kiếm khi có ảnh bìa. Bấm để lấy khung hình từ từng video và lưu làm ảnh bìa.',
            'Google only lists videos that have a thumbnail. Click to grab a frame from each video and save it as the thumbnail.',
          )}
        </p>
      </div>
      {loadError && <p className="text-xs text-red-400">{loadError}</p>}
      {items && (
        <div className="flex items-center gap-3">
          <span className="text-xs text-[#94A3B8]">
            {items.length === 0
              ? v('Mọi video đều đã có ảnh bìa.', 'Every video has a thumbnail.')
              : v(`${items.length} video chưa có ảnh bìa.`, `${items.length} videos have no thumbnail.`)}
          </span>
          {items.length > 0 && (
            <button
              onClick={runAll}
              disabled={running}
              className="rounded-lg bg-[#1E293B] px-3 py-1.5 text-xs font-semibold text-[#F8FAFC] disabled:opacity-50"
            >
              {running ? v('Đang tạo…', 'Working…') : v('Tạo ảnh bìa', 'Create thumbnails')}
            </button>
          )}
        </div>
      )}
      {log.length > 0 && (
        <ul className="max-h-40 overflow-y-auto text-xs text-[#94A3B8] space-y-0.5">
          {log.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
