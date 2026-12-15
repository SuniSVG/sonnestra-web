'use client';

import React from 'react';
import { Pencil, Eraser, PaintBucket, Minus, Square, Pipette, Plus, X } from 'lucide-react';
import type { PixelTool } from '@/lib/pixel/types';
import { isHexColor } from '@/lib/pixel/raster';
import { PIXEL_MAX_PALETTE } from '@/lib/pixel/types';
import type { Locale } from '@/lib/i18n/config';
import { pick } from '@/lib/i18n/pick';

export const TOOL_LIST: Array<{ id: PixelTool; vi: string; en: string; key: string; Icon: typeof Pencil }> = [
  { id: 'pencil', vi: 'Bút chì', en: 'Pencil', key: 'B', Icon: Pencil },
  { id: 'eraser', vi: 'Tẩy', en: 'Eraser', key: 'E', Icon: Eraser },
  { id: 'fill', vi: 'Tô loang', en: 'Fill', key: 'G', Icon: PaintBucket },
  { id: 'line', vi: 'Kẻ thẳng', en: 'Line', key: 'L', Icon: Minus },
  { id: 'rect', vi: 'Chữ nhật', en: 'Rectangle', key: 'R', Icon: Square },
  { id: 'picker', vi: 'Lấy màu', en: 'Picker', key: 'I', Icon: Pipette },
];

export interface ToolPanelProps {
  locale: Locale;
  tool: PixelTool;
  onTool: (t: PixelTool) => void;
  color: string;
  onColor: (hex: string) => void;
  palette: string[];
  onPalette: (next: string[]) => void;
}

/** Cột trái: công cụ vẽ, màu đang chọn, bảng màu của dự án. */
export default function ToolPanel({ locale, tool, onTool, color, onColor, palette, onPalette }: ToolPanelProps) {
  const upper = color.toUpperCase();
  const inPalette = palette.some((c) => c.toUpperCase() === upper);

  const addToPalette = () => {
    if (inPalette || palette.length >= PIXEL_MAX_PALETTE) return;
    onPalette([...palette, upper]);
  };
  const removeFromPalette = () => {
    onPalette(palette.filter((c) => c.toUpperCase() !== upper));
  };

  return (
    <aside className="flex w-full flex-col gap-4 overflow-y-auto p-3 text-sm">
      <section>
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#94A3B8]">{pick(locale, { en: 'Tools', vi: 'Công cụ' })}</h3>
        <div className="grid grid-cols-2 gap-1.5">
          {TOOL_LIST.map(({ id, vi, en: labelEn, key, Icon }) => {
            const active = tool === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTool(id)}
                aria-pressed={active}
                title={`${pick(locale, { en: labelEn, vi: vi })} (${key})`}
                className={`flex items-center gap-1.5 rounded-lg border px-2 py-2 text-[11px] transition ${
                  active
                    ? 'border-[#FF9F1C] bg-[#FF9F1C]/15 text-[#FF9F1C]'
                    : 'border-white/10 bg-[#0F172A] text-[#CBD5E1] hover:border-white/25'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{pick(locale, { en: labelEn, vi: vi })}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#94A3B8]">{pick(locale, { en: 'Colour', vi: 'Màu' })}</h3>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={isHexColor(upper) ? upper.toLowerCase() : '#000000'}
            onChange={(e) => onColor(e.target.value.toUpperCase())}
            aria-label={pick(locale, { en: 'Pick colour', vi: 'Chọn màu' })}
            className="h-9 w-10 cursor-pointer rounded border border-white/10 bg-transparent"
          />
          <input
            value={color}
            onChange={(e) => {
              const v = e.target.value.trim();
              if (isHexColor(v)) onColor(v.toUpperCase());
            }}
            maxLength={7}
            aria-label={pick(locale, { en: 'Hex colour', vi: 'Mã màu hex' })}
            className="min-w-0 flex-1 rounded border border-white/10 bg-[#0F172A] px-2 py-1.5 font-mono text-xs text-[#F8FAFC] outline-none focus:border-[#FF9F1C]"
          />
        </div>
        <div className="mt-2 grid grid-cols-8 gap-1">
          {palette.map((c, i) => (
            <button
              key={`${c}-${i}`}
              type="button"
              onClick={() => onColor(c.toUpperCase())}
              aria-label={c}
              title={c}
              className={`aspect-square rounded-sm border ${
                c.toUpperCase() === upper ? 'border-[#FF9F1C] ring-1 ring-[#FF9F1C]' : 'border-white/15'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
        <div className="mt-2 flex gap-1.5">
          <button
            type="button"
            onClick={addToPalette}
            disabled={inPalette || palette.length >= PIXEL_MAX_PALETTE}
            className="flex flex-1 items-center justify-center gap-1 rounded-md border border-white/10 px-2 py-1.5 text-xs text-[#CBD5E1] hover:border-white/25 disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            {pick(locale, { en: 'Add colour', vi: 'Thêm màu' })}
          </button>
          <button
            type="button"
            onClick={removeFromPalette}
            disabled={!inPalette}
            className="flex items-center justify-center gap-1 rounded-md border border-white/10 px-2 py-1.5 text-xs text-[#CBD5E1] hover:border-white/25 disabled:opacity-40"
            title={pick(locale, { en: 'Remove colour from palette', vi: 'Xóa màu khỏi bảng màu' })}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>
    </aside>
  );
}
