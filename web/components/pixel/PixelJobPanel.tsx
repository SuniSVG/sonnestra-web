'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Download, RotateCcw } from 'lucide-react';
import type { VideoJob } from '@/lib/types';
import { PIXEL_REPROCESS_CREDIT_COST } from '@/config/pricing';
import type { Locale } from '@/lib/i18n/config';
import { pick } from '@/lib/i18n/pick';

interface PixelMeta {
  width?: number;
  height?: number;
  cellSize?: number;
  colors?: number;
  colorsUsed?: number;
  bgMethod?: string;
  layout?: string;
  frames?: number;
  raw?: string[];
  mode?: string;
}

function parseMeta(text: string | null | undefined): PixelMeta {
  try {
    return JSON.parse(text || '{}') as PixelMeta;
  } catch {
    return {};
  }
}

const LAYOUT_LABEL: Record<string, [string, string]> = {
  single: ['Một khung', 'Single sprite'],
  directions8: ['8 hướng', '8 directions'],
  animation: ['Hoạt ảnh', 'Animation'],
};

/** Xem trước pixel thật (không làm mượt), thông số kỹ thuật, và xử lý lại từ khung gốc. */
export default function PixelJobPanel({ job, downloadUrl, locale }: { job: VideoJob; downloadUrl: string; locale: Locale }) {
  const router = useRouter();
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));
  const meta = parseMeta(job.result_text);
  const canReprocess = Array.isArray(meta.raw) && meta.raw.length > 0;

  const [cellSize, setCellSize] = useState<number>(meta.cellSize ?? 32);
  const [colors, setColors] = useState<number>(meta.colors ?? 16);
  const [removeBg, setRemoveBg] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const width = meta.width ?? 32;
  const height = meta.height ?? 32;
  // Phóng to đúng số nguyên lần để giữ pixel sắc nét, tối đa khoảng 480px.
  const scale = Math.max(1, Math.min(16, Math.floor(480 / Math.max(width, height))));
  const layoutName = LAYOUT_LABEL[meta.layout ?? 'single'];
  const field = 'bg-[#0B1220] border border-[#26324D] rounded-xl px-3 py-2 text-sm text-[#F8FAFC] outline-none focus:border-[#FF9F1C]';

  const reprocess = async () => {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'pixel',
          prompt: '',
          referenceImages: [],
          pixel: { mode: 'reprocess', sourceJobId: job.id, cellSize, colors, removeBg, cleanup: true },
          duration: '5s',
          aspectRatio: '1:1',
          resolution: '720p',
          style: 'cinematic',
          pipeline: 'text_to_video',
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.job?.id) {
        setError(data?.error?.message ?? v('Không xử lý lại được.', 'Could not reprocess.'));
        return;
      }
      router.push(`/jobs/${data.job.id}`);
    } catch {
      setError(v('Lỗi mạng. Vui lòng thử lại.', 'Network error. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 sm:p-8 shadow-xl space-y-6">
      <div className="flex flex-wrap gap-2 text-xs">
        <span className="bg-[#0B1220] border border-[#26324D] rounded-full px-3 py-1 text-[#CBD5E1]">{width}×{height} px</span>
        <span className="bg-[#0B1220] border border-[#26324D] rounded-full px-3 py-1 text-[#CBD5E1]">{v('Tối đa', 'Up to')} {meta.colorsUsed ?? '—'} {v('màu', 'colors')}</span>
        <span className="bg-[#0B1220] border border-[#26324D] rounded-full px-3 py-1 text-[#CBD5E1]">{layoutName ? (pick(locale, { en: layoutName[1], vi: layoutName[0] })) : '—'}</span>
        {meta.frames ? <span className="bg-[#0B1220] border border-[#26324D] rounded-full px-3 py-1 text-[#CBD5E1]">{meta.frames} {v('khung', 'frames')}</span> : null}
        {meta.bgMethod && meta.bgMethod !== 'none' ? (
          <span className="bg-[#0B1220] border border-[#26324D] rounded-full px-3 py-1 text-[#CBD5E1]">{v('Tách nền', 'BG removal')}: {meta.bgMethod}</span>
        ) : null}
      </div>

      <div className="flex justify-center rounded-xl p-4 overflow-auto" style={{ backgroundImage: 'linear-gradient(45deg,#1A2540 25%,transparent 25%),linear-gradient(-45deg,#1A2540 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#1A2540 75%),linear-gradient(-45deg,transparent 75%,#1A2540 75%)', backgroundSize: '16px 16px', backgroundColor: '#0B1220' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={downloadUrl} alt="pixel" style={{ width: width * scale, height: height * scale, imageRendering: 'pixelated' }} />
      </div>

      <div className="flex flex-wrap gap-3">
        <a href={downloadUrl} download={`sonnestra_pixel_${job.id}.png`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 bg-[#FF9F1C] hover:bg-[#FFB347] text-[#0B1220] px-5 py-2.5 rounded-xl font-bold text-sm">
          <Download className="w-4 h-4" /> {v('Tải PNG pixel', 'Download pixel PNG')}
        </a>
      </div>

      {canReprocess ? (
        <div className="border-t border-[#1A2540] pt-5 space-y-4">
          <div>
            <p className="text-sm font-bold text-[#F8FAFC]">{v('Đổi kích thước và số màu', 'Change size and palette')}</p>
            <p className="text-xs text-[#94A3B8] mt-1">
              {v(`Dùng lại khung gốc, không vẽ lại. Mỗi lần tốn ${PIXEL_REPROCESS_CREDIT_COST} credit.`, `Reuses the source frames, no new drawing. Each run costs ${PIXEL_REPROCESS_CREDIT_COST} credit.`)}
            </p>
          </div>
          <div className="grid sm:grid-cols-3 gap-3 items-end">
            <label className="flex flex-col gap-1 text-xs text-[#94A3B8]">
              {v('Kích thước ô', 'Cell size')}
              <select className={field} value={cellSize} onChange={(e) => setCellSize(Number(e.target.value))}>
                {[16, 24, 32, 48, 64, 128].map((s) => <option key={s} value={s}>{s}×{s}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs text-[#94A3B8]">
              {v('Số màu', 'Colors')}: {colors}
              <input type="range" min={8} max={32} value={colors} onChange={(e) => setColors(Number(e.target.value))} className="accent-[#FF9F1C]" />
            </label>
            <label className="flex items-center gap-2 text-sm text-[#CBD5E1]">
              <input type="checkbox" checked={removeBg} onChange={(e) => setRemoveBg(e.target.checked)} className="accent-[#FF9F1C] w-4 h-4" />
              {v('Xóa nền', 'Remove background')}
            </label>
          </div>
          {error && <p className="text-sm text-[#FCA5A5]">{error}</p>}
          <button type="button" disabled={busy} onClick={reprocess} className="inline-flex items-center gap-2 border border-[#26324D] hover:border-[#FF9F1C] disabled:opacity-60 px-5 py-2.5 rounded-xl font-semibold text-sm">
            <RotateCcw className="w-4 h-4" /> {busy ? v('Đang gửi...', 'Sending...') : v('Xử lý lại', 'Reprocess')}
          </button>
        </div>
      ) : (
        <p className="text-xs text-[#94A3B8] border-t border-[#1A2540] pt-4">
          {v('Job này không còn khung gốc nên không thể đổi kích thước. Hãy tạo job mới.', 'This job no longer has its source frames, so it cannot be resized. Create a new job.')}
        </p>
      )}
    </div>
  );
}

