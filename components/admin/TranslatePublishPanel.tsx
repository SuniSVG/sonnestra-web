'use client';

import React, { useState } from 'react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { sha256OfBlob } from '@/lib/sha256-stream';
import type { TranslateJobView, TranslateSummary } from '@/lib/admin/translate-queue';
import { pick } from '@/lib/i18n/pick';

type Feedback = { type: 'success' | 'error'; text: string };

const MAX_BYTES = 2 * 1024 * 1024 * 1024;

type TranslateModel = 'opus' | 'hachimi';
const MODEL_OPTIONS: { key: TranslateModel; vi: string; en: string }[] = [
  { key: 'opus', vi: 'OPUS-MT zh-vi (ổn định, mặc định)', en: 'OPUS-MT zh-vi (stable, default)' },
  { key: 'hachimi', vi: 'HachimiMT-30 (nhẹ, thử nghiệm)', en: 'HachimiMT-30 (light, experimental)' },
];

const TONE_CLASS: Record<TranslateJobView['tone'], string> = {
  ok: 'bg-[#34D399]/15 text-[#34D399]',
  busy: 'bg-[#60A5FA]/15 text-[#60A5FA]',
  warn: 'bg-[#FBBF24]/15 text-[#FBBF24]',
  bad: 'bg-[#F87171]/15 text-[#F87171]',
  muted: 'bg-[#94A3B8]/15 text-[#94A3B8]',
};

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

/**
 * Tab "Dịch & tự đăng": admin tải video nguồn lên, hệ thống dịch phụ đề Việt,
 * rồi tự đăng lên tab công khai với tiêu đề và mô tả lấy từ bản dịch.
 */
export default function TranslatePublishPanel({
  jobs,
  summary,
  onRefresh,
}: {
  jobs: TranslateJobView[];
  summary: TranslateSummary | null;
  onRefresh: () => void | Promise<void>;
}) {
  const locale = useLocale();
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));
  const loc = pick(locale, { en: 'en-US', vi: 'vi-VN' });

  const [file, setFile] = useState<File | null>(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [progress, setProgress] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [model, setModel] = useState<TranslateModel>('opus');

  const handleSubmit = async () => {
    setFeedback(null);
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
    // Ghi lại bước đang chạy để báo đúng lỗi cho admin (thay vì một thông điệp chung)
    let stage: 'hash' | 'ticket' | 'upload' | 'job' = 'hash';
    try {
      const sha256 = await sha256OfBlob(file);
      stage = 'ticket';
      const ticketRes = await fetch('/api/admin/translate-sources/ticket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sha256, size: file.size }),
      });
      const ticketBody = await ticketRes.json().catch(() => null);
      if (!ticketRes.ok) {
        setFeedback({ type: 'error', text: ticketBody?.error?.message ?? v('Không cấp được vé tải lên.', 'Could not issue an upload ticket.') });
        return;
      }

      stage = 'upload';
      const { status, body } = await uploadToVps(ticketBody.uploadUrl, ticketBody.ticket, file, setProgress);
      if (status !== 201) {
        const code = typeof body?.error === 'string' ? body.error : '';
        setFeedback({ type: 'error', text: v(`Tải lên VPS thất bại (${code || status}).`, `Upload to VPS failed (${code || status}).`) });
        return;
      }

      stage = 'job';
      const jobRes = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'video_translate',
          prompt: '',
          translate: { inputKey: ticketBody.inputKey, publish: true, originalName: file.name, model },
        }),
      });
      const jobBody = await jobRes.json().catch(() => null);
      if (!jobRes.ok) {
        setFeedback({
          type: 'error',
          text: v(
            `Video đã lên VPS nhưng chưa tạo được job dịch: ${jobBody?.error?.message ?? 'lỗi không xác định'}.`,
            `Video uploaded but the translation job was not created: ${jobBody?.error?.message ?? 'unknown error'}.`,
          ),
        });
        return;
      }

      setFeedback({
        type: 'success',
        text: v(`Đã xếp hàng dịch "${file.name}". Xong sẽ tự đăng lên tab Video công khai.`, `"${file.name}" is queued. It will be published to the public videos tab when done.`),
      });
      setFile(null);
      setFileInputKey((k) => k + 1);
      await onRefresh();
    } catch (err) {
      console.error('[translate-upload] lỗi ở bước', stage, err);
      const msg = {
        hash: v('Không đọc được file. Hãy chọn lại file MP4.', 'Could not read the file. Please choose the MP4 again.'),
        ticket: v('Không kết nối được máy chủ để xin vé tải lên. Kiểm tra mạng rồi thử lại.', 'Could not reach the server to get an upload ticket. Check your connection and retry.'),
        upload: v(
          'Không tải được file lên VPS (mạng bị ngắt hoặc VPS chặn kết nối từ trang này). Mở Console (F12) xem dòng CORS hoặc net::ERR nếu có, rồi báo lại.',
          'Could not upload the file to the VPS (network dropped or the VPS blocked this page). Open the Console (F12) and check for CORS or net::ERR lines.',
        ),
        job: v('Video đã lên VPS nhưng không tạo được job dịch. Thử bấm lại để tạo job mới.', 'The video reached the VPS but the translation job failed. Try again to create a new job.'),
      }[stage];
      setFeedback({ type: 'error', text: msg });
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleString(loc) : '—');

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-[#121B2E] border border-[#1E293B] p-5 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[#F8FAFC]">{v('Dịch video và tự đăng', 'Translate a video and auto-publish')}</h2>
          <p className="text-xs text-[#94A3B8] mt-1">
            {v(
              'Video gốc tiếng Trung được dịch phụ đề tiếng Việt trước. Khi xong, hệ thống tự đăng lên tab Video công khai, điền tiêu đề từ bản dịch và mô tả từ lời thoại. Không cần nhập gì thêm.',
              'The Chinese source is translated to Vietnamese subtitles first. When done, the system publishes it to the public videos tab, filling the title from the translation and the description from the dialogue. Nothing else to enter.',
            )}
          </p>
        </div>

        <div className="space-y-2">
          <span className="text-xs text-[#94A3B8]">{v('File MP4 gốc', 'Source MP4 file')}</span>
          <div className="flex flex-wrap items-center gap-3">
            <input
              key={fileInputKey}
              type="file"
              accept="video/mp4,.mp4"
              disabled={busy}
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="text-xs text-[#94A3B8] file:mr-3 file:rounded-lg file:border-0 file:bg-[#1E293B] file:px-3 file:py-2 file:text-[#F8FAFC]"
            />
            <span className="text-xs text-[#94A3B8]">{file ? `${file.name} (${(file.size / 1024 / 1024).toFixed(1)} MB)` : v('Chưa chọn file', 'No file chosen')}</span>
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-xs text-[#94A3B8]">{v('Model dịch', 'Translation model')}</span>
          <select
            value={model}
            disabled={busy}
            onChange={(e) => setModel(e.target.value as TranslateModel)}
            className="block w-full max-w-md rounded-xl bg-[#0B1220] border border-[#1E293B] px-3 py-2 text-xs text-[#F8FAFC]"
          >
            {MODEL_OPTIONS.map((m) => (
              <option key={m.key} value={m.key}>{pick(locale, { en: m.en, vi: m.vi })}</option>
            ))}
          </select>
        </div>

        {busy && progress !== null && (
          <div className="text-xs text-[#94A3B8]">
            {v('Đang tải lên VPS:', 'Uploading to VPS:')} {Math.round(progress * 100)}%
          </div>
        )}

        {feedback && (
          <div
            className={`text-xs rounded-xl px-3 py-2 border ${
              feedback.type === 'success'
                ? 'bg-[#34D399]/10 border-[#34D399]/30 text-[#34D399]'
                : 'bg-[#F87171]/10 border-[#F87171]/30 text-[#F87171]'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <button
          onClick={handleSubmit}
          disabled={busy || !file}
          className="px-5 py-2.5 rounded-xl bg-[#FF9F1C] text-[#0B1220] text-sm font-bold disabled:opacity-50"
        >
          {busy ? v('Đang xử lý...', 'Working...') : v('Tải lên và đưa vào hàng dịch', 'Upload and queue for translation')}
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
        {[
          [v('Tổng job', 'Total jobs'), summary?.total ?? 0],
          [v('Đang chờ', 'Queued'), summary?.queued ?? 0],
          [v('Đang dịch', 'Translating'), summary?.running ?? 0],
          [v('Xong', 'Done'), summary?.done ?? 0],
          [v('Đã đăng công khai', 'Published'), summary?.published ?? 0],
        ].map(([label, value]) => (
          <div key={String(label)} className="bg-[#121B2E] border border-[#26324D] rounded-xl p-3">
            <span className="text-[10px] text-[#94A3B8] block">{label}</span>
            <span className="text-lg font-bold text-[#F8FAFC]">{value}</span>
          </div>
        ))}
      </div>

      <div className="bg-[#121B2E] border border-[#26324D] rounded-2xl shadow-xl overflow-hidden">
        <div className="p-4 border-b border-[#26324D] text-xs font-bold text-[#F8FAFC] flex items-center justify-between">
          <span>{v('Hàng chờ dịch', 'Translation queue')}</span>
          <span className="text-[10px] text-[#94A3B8] font-normal">{v('Tự làm mới mỗi 15 giây', 'Refreshes every 15 seconds')}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#0B1220] text-[#94A3B8] text-[10px] uppercase">
              <tr>
                <th className="px-3 py-2">{v('Tạo lúc', 'Created')}</th>
                <th className="px-3 py-2">{v('File gốc', 'Source file')}</th>
                <th className="px-3 py-2">{v('Trạng thái', 'Status')}</th>
                <th className="px-3 py-2">{v('Tiêu đề đã dịch', 'Translated title')}</th>
                <th className="px-3 py-2">{v('Công khai', 'Public')}</th>
                <th className="px-3 py-2">{v('Lỗi', 'Error')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A2540] text-[#F8FAFC]">
              {jobs.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-center text-[#94A3B8]">
                    {v('Chưa có job dịch nào.', 'No translation jobs yet.')}
                  </td>
                </tr>
              )}
              {jobs.map((j) => (
                <tr key={j.id} className="align-top">
                  <td className="px-3 py-2 text-[#94A3B8] whitespace-nowrap">{fmt(j.createdAt)}</td>
                  <td className="px-3 py-2 break-all">{j.originalName ?? '—'}</td>
                  <td className="px-3 py-2">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${TONE_CLASS[j.tone]}`}>
                      {pick(locale, { en: j.statusLabel.en, vi: j.statusLabel.vi })}
                    </span>
                    {j.finishedAt && <div className="text-[10px] text-[#94A3B8] mt-1">{fmt(j.finishedAt)}</div>}
                  </td>
                  <td className="px-3 py-2 max-w-xs break-words">{j.title ?? '—'}</td>
                  <td className="px-3 py-2">
                    {j.publicVideoId ? (
                      <span className="text-[#34D399] font-semibold">{v('Đã đăng', 'Published')}</span>
                    ) : j.publishError ? (
                      <span className="text-[#F87171]" title={j.publishError}>{v('Chưa đăng được', 'Not published')}</span>
                    ) : (
                      <span className="text-[#94A3B8]">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-[#F87171] max-w-xs break-words">{j.publishError ?? j.error ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
