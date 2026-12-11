'use client';

import React from 'react';
import { Eye, EyeOff, Lock, Unlock, ArrowUp, ArrowDown, Plus, Trash2 } from 'lucide-react';
import type { PixelLayer } from '@/lib/pixel/types';
import { PIXEL_MAX_LAYERS } from '@/lib/pixel/types';

export interface LayerPanelProps {
  en: boolean;
  /** Thứ tự từ dưới lên trên, như trong tài liệu. Hiển thị ngược lại để lớp trên cùng nằm trên đầu danh sách. */
  layers: PixelLayer[];
  activeLayerId: string;
  onSelect: (id: string) => void;
  onAdd: () => void;
  onRemove: (id: string) => void;
  /** +1 nghĩa là đưa lớp lên trên (chỉ số tăng), -1 là xuống dưới. */
  onMove: (id: string, delta: -1 | 1) => void;
  onPatch: (id: string, patch: Partial<Omit<PixelLayer, 'id'>>) => void;
}

/** Cột phải: quản lý lớp. Lớp ẩn và lớp khóa được hiển thị nhưng không cho vẽ. */
export default function LayerPanel({ en, layers, activeLayerId, onSelect, onAdd, onRemove, onMove, onPatch }: LayerPanelProps) {
  const top = layers.length - 1;
  const ordered = layers.map((l, index) => ({ layer: l, index })).reverse();
  const canAdd = layers.length < PIXEL_MAX_LAYERS;

  return (
    <aside className="flex w-full flex-col gap-3 overflow-y-auto p-3 text-sm">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-wide text-[#94A3B8]">{en ? 'Layers' : 'Lớp'}</h3>
        <button
          type="button"
          onClick={onAdd}
          disabled={!canAdd}
          className="flex items-center gap-1 rounded-md border border-white/10 px-2 py-1 text-xs text-[#CBD5E1] hover:border-white/25 disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" />
          {en ? 'Layer' : 'Lớp mới'}
        </button>
      </div>

      <ul className="flex flex-col gap-1.5">
        {ordered.map(({ layer, index }) => {
          const active = layer.id === activeLayerId;
          return (
            <li
              key={layer.id}
              className={`rounded-lg border p-2 ${
                active ? 'border-[#FF9F1C] bg-[#FF9F1C]/10' : 'border-white/10 bg-[#0F172A]'
              }`}
            >
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onSelect(layer.id)}
                  className={`min-w-0 flex-1 truncate text-left text-sm font-semibold ${active ? 'text-[#FF9F1C]' : 'text-[#F8FAFC]'}`}
                  title={layer.name}
                >
                  {layer.name}
                </button>
                <IconBtn
                  label={layer.visible ? (en ? 'Hide layer' : 'Ẩn lớp') : (en ? 'Show layer' : 'Hiện lớp')}
                  onClick={() => onPatch(layer.id, { visible: !layer.visible })}
                >
                  {layer.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                </IconBtn>
                <IconBtn
                  label={layer.locked ? (en ? 'Unlock layer' : 'Mở khóa lớp') : (en ? 'Lock layer' : 'Khóa lớp')}
                  onClick={() => onPatch(layer.id, { locked: !layer.locked })}
                >
                  {layer.locked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                </IconBtn>
              </div>

              <div className="mt-1.5 flex items-center gap-2">
                <span className="w-12 whitespace-nowrap text-[11px] text-[#94A3B8]">{en ? 'Opacity' : 'Độ mờ'}</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(layer.opacity * 100)}
                  onChange={(e) => onPatch(layer.id, { opacity: Number(e.target.value) / 100 })}
                  aria-label={en ? 'Layer opacity' : 'Độ mờ lớp'}
                  className="flex-1 accent-[#FF9F1C]"
                />
                <span className="w-10 text-right font-mono text-[11px] text-[#CBD5E1]">{Math.round(layer.opacity * 100)}%</span>
              </div>

              <div className="mt-1.5 flex items-center justify-end gap-1">
                <IconBtn label={en ? 'Move up' : 'Đưa lên'} onClick={() => onMove(layer.id, 1)} disabled={index === top}>
                  <ArrowUp className="h-3.5 w-3.5" />
                </IconBtn>
                <IconBtn label={en ? 'Move down' : 'Đưa xuống'} onClick={() => onMove(layer.id, -1)} disabled={index === 0}>
                  <ArrowDown className="h-3.5 w-3.5" />
                </IconBtn>
                <IconBtn label={en ? 'Delete layer' : 'Xóa lớp'} onClick={() => onRemove(layer.id)} disabled={layers.length <= 1}>
                  <Trash2 className="h-3.5 w-3.5" />
                </IconBtn>
              </div>
            </li>
          );
        })}
      </ul>
    </aside>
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
      className="flex h-6 w-6 items-center justify-center rounded text-[#CBD5E1] hover:bg-white/10 disabled:opacity-30"
    >
      {children}
    </button>
  );
}
