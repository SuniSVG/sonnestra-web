'use client';

import React from 'react';
import { Film } from 'lucide-react';
import { MOTION_PRESETS, type MotionPresetId } from '@/lib/pixel/motion';
import type { Locale } from '@/lib/i18n/config';
import { pick } from '@/lib/i18n/pick';

export interface MotionPanelProps {
  locale: Locale;
  disabled: boolean;
  onApply: (id: MotionPresetId) => void;
}

/** Preset chuyển động: chọn một kiểu, rồi tạo các khung chuyển động ngay sau khung đang chọn. */
export default function MotionPanel({ locale, disabled, onApply }: MotionPanelProps) {
  const [selected, setSelected] = React.useState<MotionPresetId>('bob');
  const preset = MOTION_PRESETS.find((p) => p.id === selected) ?? MOTION_PRESETS[0];

  return (
    <section className="flex flex-col gap-2 border-t border-white/10 p-3 text-sm">
      <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#94A3B8]">
        <Film className="h-3.5 w-3.5" />
        {pick(locale, { en: 'Motion', vi: 'Chuyển động' })}
      </h3>
      <div className="grid grid-cols-2 gap-1.5">
        {MOTION_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setSelected(p.id)}
            aria-pressed={p.id === selected}
            className={`truncate rounded-md border px-2 py-1.5 text-left text-[11px] ${
              p.id === selected ? 'border-[#FF9F1C] bg-[#FF9F1C]/10 text-[#FF9F1C]' : 'border-white/10 text-[#CBD5E1] hover:border-white/25'
            }`}
          >
            {pick(locale, { en: p.name.en, vi: p.name.vi })}
          </button>
        ))}
      </div>
      <p className="text-[11px] leading-snug text-[#94A3B8]">{pick(locale, { en: preset.hint.en, vi: preset.hint.vi })}</p>
      <button
        type="button"
        onClick={() => onApply(selected)}
        disabled={disabled}
        className="rounded-md bg-white/10 px-2 py-1.5 text-xs font-semibold text-[#F8FAFC] hover:bg-white/20 disabled:opacity-40"
      >
        {pick(locale, { en: `Add ${preset.steps.length} frames after this one`, vi: `Tạo ${preset.steps.length} khung sau khung này` })}
      </button>
      <p className="text-[10px] text-[#64748B]">
        {pick(locale, { en: 'Applies to every layer. The source frame is kept.', vi: 'Áp dụng cho mọi lớp. Khung gốc được giữ nguyên.' })}
      </p>
    </section>
  );
}
