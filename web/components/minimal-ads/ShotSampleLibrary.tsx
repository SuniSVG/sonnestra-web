'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { MINIMAL_MOTIONS, MOTION_GROUPS, MOTION_NAME, type MinimalMotion } from '@/lib/minimal-ads/contract';
import type { Locale } from '@/lib/i18n/config';
import { pick } from '@/lib/i18n/pick';

/** Clip mẫu 4 giây nằm trong public/shot-samples/motions/<id>.mp4. Khung đầu (frames/<id>-start.jpg) làm poster. */
const MOTION_BASE = '/shot-samples/motions';
const FRAME_BASE = '/shot-samples/frames';

/** Mọi shot mẫu, không tính 'auto' (auto là lựa chọn mặc định, không có khung riêng). */
const SAMPLES = MINIMAL_MOTIONS.filter((m): m is Exclude<MinimalMotion, 'auto'> => m !== 'auto');
export const SAMPLE_COUNT = SAMPLES.length;

/** Nhóm để lọc, bỏ nhóm 'Tự động' vì nó không phải một shot. */
const FILTER_GROUPS = MOTION_GROUPS.filter((g) => g.category !== 'Tự động');

interface Props {
  open: boolean;
  /** Chuyển động đang chọn trong form, để đánh dấu 'Đang dùng'. */
  selected: MinimalMotion;
  /** Bấm 'Thêm vào video': đặt chuyển động cho video đang tạo. */
  onPick: (motion: MinimalMotion) => void;
  onClose: () => void;
  locale: Locale;
}

/**
 * Một shot mẫu: video chuyển động, tên, mô tả và nút thêm.
 * Di chuột vào để xem trước (trên cảm ứng: chạm để phát/dừng). Chưa phát thì hiện khung đầu.
 */
function SampleCard({ id, selected, locale, onPick }: { id: Exclude<MinimalMotion, 'auto'>; selected: boolean; locale: Locale; onPick: (m: MinimalMotion) => void }) {
  const name = pick(locale, { en: MOTION_NAME[id].en, vi: MOTION_NAME[id].vi });
  const hint = pick(locale, { en: MOTION_NAME[id].hint.en, vi: MOTION_NAME[id].hint.vi });
  const videoRef = useRef<HTMLVideoElement>(null);

  const play = () => {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = 0;
    void el.play().catch(() => {
      /* trình duyệt chặn tự phát: bỏ qua, người dùng vẫn có thể chạm lại */
    });
  };
  const stop = () => {
    const el = videoRef.current;
    if (!el) return;
    el.pause();
    el.currentTime = 0;
  };

  return (
    <div className="space-y-2 min-w-0">
      <button
        type="button"
        onMouseEnter={play}
        onMouseLeave={stop}
        onClick={() => {
          const el = videoRef.current;
          if (!el) return;
          if (el.paused) void el.play().catch(() => {});
          else stop();
        }}
        aria-label={pick(locale, { en: `Preview ${name}`, vi: `Xem trước ${name}` })}
        className="relative block w-full overflow-hidden rounded-lg bg-black"
      >
        <video
          ref={videoRef}
          src={`${MOTION_BASE}/${id}.mp4`}
          poster={`${FRAME_BASE}/${id}-start.jpg`}
          muted
          loop
          playsInline
          preload="none"
          aria-hidden="true"
          className="w-full h-auto aspect-[9/16] object-cover"
        />
      </button>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-[#F8FAFC] truncate">{name}</p>
        <p className="text-[11px] text-[#64748B] line-clamp-2 min-h-[2rem]">{hint}</p>
      </div>
      <button
        type="button"
        onClick={() => onPick(id)}
        disabled={selected}
        className={`w-full inline-flex items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
          selected
            ? 'bg-[#1E293B] text-[#94A3B8] cursor-default'
            : 'bg-[#FF9F1C] text-[#0B1220] hover:bg-[#FFB347]'
        }`}
      >
        {selected ? (
          <>
            <Check className="w-3.5 h-3.5" /> {pick(locale, { en: 'In use', vi: 'Đang dùng' })}
          </>
        ) : (
          pick(locale, { en: 'Add to video', vi: 'Thêm vào video' })
        )}
      </button>
    </div>
  );
}

/** Thư viện shot mẫu, mở bằng một nút. Lọc theo nhóm, tìm theo tên hoặc mô tả, thêm shot vào video. */
export default function ShotSampleLibrary({ open, selected, onPick, onClose, locale }: Props) {
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));
  const [category, setCategory] = useState<string>('');
  const [query, setQuery] = useState('');

  // Esc đóng modal; khóa cuộn trang nền khi đang mở.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SAMPLES.filter((m) => {
      const n = MOTION_NAME[m];
      if (category && n.category !== category) return false;
      if (!q) return true;
      return [n.vi, n.en, n.hint.vi, n.hint.en].some((s) => s.toLowerCase().includes(q));
    });
  }, [category, query]);

  if (!open) return null;

  const chip = (active: boolean) =>
    `rounded-full px-3 py-1 text-xs font-semibold border transition-colors ${
      active ? 'bg-[#FF9F1C] border-[#FF9F1C] text-[#0B1220]' : 'border-[#26324D] text-[#CBD5E1] hover:border-[#FF9F1C]'
    }`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shot-sample-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-6xl max-h-[90vh] flex flex-col rounded-2xl border border-[#26324D] bg-[#0F172A] shadow-2xl">
        <div className="flex items-start justify-between gap-4 p-5 border-b border-[#26324D]">
          <div className="min-w-0">
            <h2 id="shot-sample-title" className="text-base font-bold text-[#F8FAFC]">
              {v('Thư viện shot mẫu', 'Sample shot library')}
            </h2>
            <p className="text-xs text-[#94A3B8] mt-1">
              {v(
                `${SAMPLE_COUNT} shot. Di chuột vào mỗi shot để xem chuyển động, rồi bấm "Thêm vào video".`,
                `${SAMPLE_COUNT} shots. Hover over a shot to preview its motion, then click "Add to video".`,
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={v('Đóng', 'Close')}
            className="shrink-0 p-2 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1E293B]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={v('Tìm shot theo tên hoặc mô tả', 'Search by name or description')}
              aria-label={v('Tìm shot mẫu', 'Search sample shots')}
              className="w-full sm:max-w-xs bg-[#0B1220] border border-[#26324D] rounded-xl px-3 py-2 text-sm text-[#F8FAFC] placeholder:text-[#475569] focus:outline-none focus:border-[#FF9F1C]"
            />
            <div className="flex flex-wrap gap-2" role="group" aria-label={v('Lọc theo nhóm', 'Filter by group')}>
              <button type="button" aria-pressed={category === ''} onClick={() => setCategory('')} className={chip(category === '')}>
                {v('Tất cả', 'All')}
              </button>
              {FILTER_GROUPS.map((g) => (
                <button
                  key={g.category}
                  type="button"
                  aria-pressed={category === g.category}
                  onClick={() => setCategory(g.category)}
                  className={chip(category === g.category)}
                >
                  {pick(locale, { en: g.categoryEn, vi: g.category })}
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs text-[#64748B]">
            {v(`${shown.length} shot`, `${shown.length} shots`)}
          </p>

          {shown.length === 0 ? (
            <p className="text-sm text-[#64748B]">{v('Không có shot khớp bộ lọc.', 'No shots match these filters.')}</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {shown.map((m) => (
                <SampleCard key={m} id={m} selected={m === selected} locale={locale} onPick={onPick} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
