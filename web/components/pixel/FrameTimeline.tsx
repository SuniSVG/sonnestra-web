'use client';

import { flattenOverChecker } from '@/lib/pixel/raster';
import React, { useEffect, useMemo, useRef } from 'react';
import { ChevronLeft, ChevronRight, Copy, Pause, Play, Plus, Trash2 } from 'lucide-react';
import { compositeFrame } from '@/lib/pixel/document';
import type { PixelDocument } from '@/lib/pixel/types';
import { PIXEL_MAX_DURATION_MS, PIXEL_MAX_FRAMES, PIXEL_MIN_DURATION_MS } from '@/lib/pixel/types';
import type { Locale } from '@/lib/i18n/config';
import { pick } from '@/lib/i18n/pick';

export interface FrameTimelineProps {
  locale: Locale;
  doc: PixelDocument;
  activeFrameId: string;
  /** Khung đang hiện khi phát thử. Khác với khung đang chọn để sửa. */
  shownFrameId: string;
  playing: boolean;
  onTogglePlay: () => void;
  onSelect: (id: string) => void;
  onAdd: () => void;
  onDuplicate: () => void;
  onRemove: () => void;
  onMove: (delta: -1 | 1) => void;
  onDuration: (ms: number) => void;
}

/** Dải khung bên dưới: chọn, thêm, nhân bản, xóa, đổi thứ tự và thời lượng. */
export default function FrameTimeline(props: FrameTimelineProps) {
  const { locale, doc, activeFrameId, shownFrameId, playing, onTogglePlay, onSelect, onAdd, onDuplicate, onRemove, onMove, onDuration } = props;
  const activeIndex = doc.frames.findIndex((f) => f.id === activeFrameId);
  const active = doc.frames[activeIndex];
  const canAdd = doc.frames.length < PIXEL_MAX_FRAMES;
  const totalMs = useMemo(() => doc.frames.reduce((s, f) => s + f.duration, 0), [doc.frames]);

  return (
    <div className="flex flex-col gap-2 border-t border-white/10 bg-[#0B1220] px-3 py-2">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <button
          type="button"
          onClick={onTogglePlay}
          className="flex items-center gap-1 rounded-md bg-[#FF9F1C] px-2.5 py-1.5 font-bold text-[#0B1220] hover:brightness-110"
        >
          {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          {playing ? (pick(locale, { en: 'Stop', vi: 'Dừng' })) : (pick(locale, { en: 'Play', vi: 'Phát thử' }))}
        </button>
        <span className="font-mono text-[#94A3B8]">
          {pick(locale, { en: 'Frame', vi: 'Khung' })} {activeIndex + 1}/{doc.frames.length} · {(totalMs / 1000).toFixed(2)}s
        </span>
        <div className="ml-auto flex items-center gap-1.5">
          <label className="flex items-center gap-1.5 text-[#94A3B8]">
            {pick(locale, { en: 'Duration', vi: 'Thời lượng' })}
            <input
              type="number"
              min={PIXEL_MIN_DURATION_MS}
              max={PIXEL_MAX_DURATION_MS}
              step={10}
              value={active?.duration ?? 100}
              onChange={(e) => onDuration(Number(e.target.value))}
              disabled={!active}
              className="w-20 rounded border border-white/10 bg-[#0F172A] px-2 py-1 font-mono text-[#F8FAFC] outline-none focus:border-[#FF9F1C]"
            />
            <span>ms</span>
          </label>
          <IconBtn label={pick(locale, { en: 'Move frame left', vi: 'Chuyển khung sang trái' })} onClick={() => onMove(-1)} disabled={activeIndex <= 0}>
            <ChevronLeft className="h-4 w-4" />
          </IconBtn>
          <IconBtn label={pick(locale, { en: 'Move frame right', vi: 'Chuyển khung sang phải' })} onClick={() => onMove(1)} disabled={activeIndex < 0 || activeIndex >= doc.frames.length - 1}>
            <ChevronRight className="h-4 w-4" />
          </IconBtn>
          <IconBtn label={pick(locale, { en: 'Duplicate frame', vi: 'Nhân bản khung' })} onClick={onDuplicate} disabled={!canAdd}>
            <Copy className="h-4 w-4" />
          </IconBtn>
          <IconBtn label={pick(locale, { en: 'Add frame', vi: 'Thêm khung' })} onClick={onAdd} disabled={!canAdd}>
            <Plus className="h-4 w-4" />
          </IconBtn>
          <IconBtn label={pick(locale, { en: 'Delete frame', vi: 'Xóa khung' })} onClick={onRemove} disabled={doc.frames.length <= 1}>
            <Trash2 className="h-4 w-4" />
          </IconBtn>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {doc.frames.map((frame, i) => (
          <FrameThumb
            key={frame.id}
            doc={doc}
            frameId={frame.id}
            index={i}
            duration={frame.duration}
            selected={frame.id === activeFrameId}
            shown={playing && frame.id === shownFrameId}
            onSelect={() => onSelect(frame.id)}
          />
        ))}
      </div>
    </div>
  );
}

function FrameThumb({
  doc, frameId, index, duration, selected, shown, onSelect,
}: {
  doc: PixelDocument;
  frameId: string;
  index: number;
  duration: number;
  selected: boolean;
  shown: boolean;
  onSelect: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const img = useMemo(() => compositeFrame(doc, frameId), [doc, frameId]);
  const thumbH = 44;
  const thumbW = Math.max(8, Math.round((thumbH * doc.width) / doc.height));

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    if (c.width !== doc.width) c.width = doc.width;
    if (c.height !== doc.height) c.height = doc.height;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.putImageData(new ImageData(flattenOverChecker(img, doc.width, doc.height), doc.width, doc.height), 0, 0);
  }, [img, doc.width, doc.height]);

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={selected ? 'true' : undefined}
      className={`flex shrink-0 flex-col items-center gap-1 rounded-md border p-1 text-[10px] ${
        selected ? 'border-[#FF9F1C] bg-[#FF9F1C]/10' : shown ? 'border-[#7BD36A]' : 'border-white/10 hover:border-white/25'
      }`}
    >
      <span
        className="block rounded-sm"
        style={{
          width: thumbW,
          height: thumbH,
          backgroundColor: '#0F172A',
        }}
      >
        <canvas ref={ref} width={doc.width} height={doc.height} style={{ width: thumbW, height: thumbH, imageRendering: 'pixelated', display: 'block' }} />
      </span>
      <span className="font-mono text-[#94A3B8]">
        {index + 1} · {duration}ms
      </span>
    </button>
  );
}

function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="flex h-7 w-7 items-center justify-center rounded border border-white/10 text-[#CBD5E1] hover:border-white/25 disabled:opacity-30"
    >
      {children}
    </button>
  );
}
