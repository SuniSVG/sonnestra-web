'use client';

import React, { useMemo, useRef, useState } from 'react';
import { Library, Upload } from 'lucide-react';
import { ASSETS, ASSET_CATEGORIES, ASSET_LICENSE, assetSize, assetToBuffer, type AssetCategory, type PixelAsset } from '@/lib/pixel/assets';
import { IMPORT_ACCEPT, IMPORT_MAX_SIDE } from '@/lib/pixel/import';
import PixelPreview from './PixelPreview';

export type AssetPlaceMode = 'stamp' | 'layer';

export interface AssetPanelProps {
  en: boolean;
  disabled: boolean;
  imported: PixelAsset[];
  onPlace: (asset: PixelAsset, mode: AssetPlaceMode) => void;
  onImport: (file: File) => void;
}

/** Thư viện asset miễn phí (CC0). Bấm một asset để dán vào lớp đang chọn, hoặc tạo lớp mới chứa nó. */
export default function AssetPanel({ en, disabled, imported, onPlace, onImport }: AssetPanelProps) {
  const [mode, setMode] = useState<AssetPlaceMode>('stamp');
  const [category, setCategory] = useState<AssetCategory | 'all'>('all');
  const fileRef = useRef<HTMLInputElement>(null);
  const all = useMemo(() => [...ASSETS, ...imported], [imported]);
  const list = useMemo(() => all.filter((a) => category === 'all' || a.category === category), [all, category]);

  return (
    <section className="flex flex-col gap-2 border-t border-white/10 p-3 text-sm">
      <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#94A3B8]">
        <Library className="h-3.5 w-3.5" />
        {en ? 'Asset library' : 'Thư viện asset'}
      </h3>

      <div className="flex flex-wrap gap-1">
        <FilterChip active={category === 'all'} onClick={() => setCategory('all')} label={en ? 'All' : 'Tất cả'} />
        {(Object.keys(ASSET_CATEGORIES) as AssetCategory[]).filter((c) => c !== 'imported' || imported.length > 0).map((c) => (
          <FilterChip key={c} active={category === c} onClick={() => setCategory(c)} label={en ? ASSET_CATEGORIES[c].en : ASSET_CATEGORIES[c].vi} />
        ))}
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {list.map((asset) => {
          const { buf, width, height } = assetToBuffer(asset);
          const size = assetSize(asset);
          const label = en ? asset.name.en : asset.name.vi;
          return (
            <button
              key={asset.id}
              type="button"
              onClick={() => onPlace(asset, mode)}
              disabled={disabled}
              title={label}
              aria-label={label}
              className="flex flex-col items-center gap-1 rounded-md border border-white/10 bg-[#0F172A] p-1.5 hover:border-white/30 disabled:opacity-40"
            >
              <span
                className="flex h-12 w-full items-center justify-center"
                style={{
                  backgroundImage: 'conic-gradient(#1E293B 25%, #0F172A 0 50%, #1E293B 0 75%, #0F172A 0)',
                  backgroundSize: '8px 8px',
                }}
              >
                <PixelPreview buf={buf} width={width} height={height} size={40} />
                <span className="sr-only">{size.width}×{size.height}</span>
              </span>
              <span className="w-full truncate text-center text-[10px] text-[#CBD5E1]">{label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex gap-1 text-[11px]">
        <FilterChip active={mode === 'stamp'} onClick={() => setMode('stamp')} label={en ? 'Stamp on layer' : 'Dán vào lớp'} />
        <FilterChip active={mode === 'layer'} onClick={() => setMode('layer')} label={en ? 'Onto new layer' : 'Thành lớp mới'} />
      </div>
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        disabled={disabled}
        className="flex items-center justify-center gap-1.5 rounded-md border border-dashed border-white/20 px-2 py-1.5 text-xs text-[#CBD5E1] hover:border-white/40 disabled:opacity-40"
      >
        <Upload className="h-3.5 w-3.5" />
        {en ? 'Import PNG asset' : 'Nhập PNG làm asset'}
      </button>
      <input
        ref={fileRef}
        type="file"
        accept={IMPORT_ACCEPT}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onImport(f);
          e.target.value = '';
        }}
      />
      <p className="text-[10px] leading-snug text-[#64748B]">
        {en
          ? `Built-in assets: CC0-1.0, made by Sonnestra. Imported images stay in this session only and up to ${IMPORT_MAX_SIDE}×${IMPORT_MAX_SIDE} px. Check each file's licence before using it.`
          : `Asset có sẵn: CC0-1.0, do Sonnestra tạo. Ảnh nhập chỉ có trong phiên này, tối đa ${IMPORT_MAX_SIDE}×${IMPORT_MAX_SIDE} px. Hãy kiểm tra giấy phép từng file trước khi dùng.`}
      </p>
    </section>
  );
}

function FilterChip({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full border px-2 py-0.5 text-[10px] ${
        active ? 'border-[#FF9F1C] bg-[#FF9F1C]/15 text-[#FF9F1C]' : 'border-white/10 text-[#94A3B8] hover:border-white/25'
      }`}
    >
      {label}
    </button>
  );
}
