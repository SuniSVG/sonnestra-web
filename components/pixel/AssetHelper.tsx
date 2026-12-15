'use client';

import React, { useMemo, useRef, useState } from 'react';
import { Library, Search, Upload } from 'lucide-react';
import { ASSETS, ASSET_CATEGORIES, ASSET_LICENSE, assetSize, assetToBuffer, type AssetCategory, type PixelAsset } from '@/lib/pixel/assets';
import { flattenOverChecker } from '@/lib/pixel/raster';
import { IMPORT_ACCEPT, IMPORT_MAX_SIDE } from '@/lib/pixel/import';
import PixelPreview from './PixelPreview';
import type { AssetPlaceMode } from './AssetPanel';
import type { Locale } from '@/lib/i18n/config';
import { pick } from '@/lib/i18n/pick';

export interface AssetHelperProps {
  locale: Locale;
  disabled: boolean;
  imported: PixelAsset[];
  onPlace: (asset: PixelAsset, mode: AssetPlaceMode) => void;
  onImport: (file: File) => void;
}

/**
 * Assets Helper: thư viện asset lớn dạng tab. Tìm theo tên, lọc theo nhóm, chọn một asset để dán
 * vào lớp đang chọn hoặc tạo lớp mới. Sau khi chọn, trình vẽ được mở để xem kết quả.
 */
export default function AssetHelper({ locale, disabled, imported, onPlace, onImport }: AssetHelperProps) {
  const [mode, setMode] = useState<AssetPlaceMode>('stamp');
  const [category, setCategory] = useState<AssetCategory | 'all'>('all');
  const [query, setQuery] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const all = useMemo(() => [...ASSETS, ...imported], [imported]);
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter((a) => {
      if (category !== 'all' && a.category !== category) return false;
      if (!q) return true;
      return a.name.vi.toLowerCase().includes(q) || a.name.en.toLowerCase().includes(q) || a.id.includes(q);
    });
  }, [all, category, query]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: all.length };
    for (const a of all) c[a.category] = (c[a.category] ?? 0) + 1;
    return c;
  }, [all]);

  const categories = (Object.keys(ASSET_CATEGORIES) as AssetCategory[]).filter((c) => c !== 'imported' || imported.length > 0);
  const t = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto bg-[#0B1220] p-4 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-[#F8FAFC]">
            <Library className="h-5 w-5 text-[#FF9F1C]" />
            {t('Thư viện asset', 'Asset library')}
          </h2>
          <p className="mt-1 text-xs text-[#94A3B8]">
            {t(`${all.length} asset pixel sẵn có. Chọn một asset để đưa vào trình vẽ.`, `${all.length} ready-made pixel assets. Pick one to send it to the editor.`)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex overflow-hidden rounded-lg border border-white/10 text-xs">
            <button type="button" onClick={() => setMode('stamp')} className={`px-3 py-2 ${mode === 'stamp' ? 'bg-[#FF9F1C] font-bold text-[#0B1220]' : 'text-[#CBD5E1] hover:bg-white/5'}`}>
              {t('Dán vào lớp', 'Stamp on layer')}
            </button>
            <button type="button" onClick={() => setMode('layer')} className={`px-3 py-2 ${mode === 'layer' ? 'bg-[#FF9F1C] font-bold text-[#0B1220]' : 'text-[#CBD5E1] hover:bg-white/5'}`}>
              {t('Thành lớp mới', 'New layer')}
            </button>
          </div>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={disabled}
            className="flex items-center gap-1.5 rounded-lg border border-dashed border-white/25 px-3 py-2 text-xs text-[#CBD5E1] hover:border-white/50 disabled:opacity-40"
          >
            <Upload className="h-3.5 w-3.5" />
            {t('Nhập PNG làm asset', 'Import PNG asset')}
          </button>
          <input ref={fileRef} type="file" accept={IMPORT_ACCEPT} className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) onImport(f); e.target.value = ''; }} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex min-w-[220px] flex-1 items-center gap-2 rounded-lg border border-white/10 bg-[#0F172A] px-3 py-2 md:max-w-sm">
          <Search className="h-4 w-4 text-[#64748B]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('Tìm asset (ví dụ: kiếm, ma, cây)', 'Search assets (e.g. sword, ghost, tree)')}
            className="w-full bg-transparent text-sm text-[#F8FAFC] outline-none placeholder:text-[#64748B]"
          />
        </label>
        <div className="flex flex-wrap gap-1.5">
          <Chip active={category === 'all'} onClick={() => setCategory('all')} label={`${t('Tất cả', 'All')} · ${counts.all}`} />
          {categories.map((c) => (
            <Chip key={c} active={category === c} onClick={() => setCategory(c)} label={`${pick(locale, { en: ASSET_CATEGORIES[c].en, vi: ASSET_CATEGORIES[c].vi })} · ${counts[c] ?? 0}`} />
          ))}
        </div>
      </div>

      {list.length === 0 ? (
        <p className="py-16 text-center text-sm text-[#64748B]">{t('Không có asset nào khớp tìm kiếm.', 'No assets match your search.')}</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(132px,1fr))] gap-3">
          {list.map((asset) => {
            const { buf: raw, width, height } = assetToBuffer(asset);
            const buf = flattenOverChecker(raw, width, height);
            const size = assetSize(asset);
            const label = pick(locale, { en: asset.name.en, vi: asset.name.vi });
            return (
              <button
                key={asset.id}
                type="button"
                onClick={() => onPlace(asset, mode)}
                disabled={disabled}
                title={label}
                aria-label={label}
                className="group flex flex-col items-stretch gap-2 rounded-xl border border-white/10 bg-[#111B2E] p-3 text-left transition hover:-translate-y-0.5 hover:border-[#FF9F1C]/60 disabled:opacity-40"
              >
                <span className="flex h-28 items-center justify-center rounded-lg bg-[#0F172A]">
                  <PixelPreview buf={buf} width={width} height={height} size={96} />
                </span>
                <span className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-semibold text-[#F8FAFC]">{label}</span>
                  <span className="shrink-0 font-mono text-[10px] text-[#64748B]">{size.width}×{size.height}</span>
                </span>
                <span className="truncate text-[10px] uppercase tracking-wide text-[#64748B]">
                  {pick(locale, { en: ASSET_CATEGORIES[asset.category].en, vi: ASSET_CATEGORIES[asset.category].vi })}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <p className="mt-auto text-[11px] leading-relaxed text-[#64748B]">
        {t(
          `Asset có sẵn: ${ASSET_LICENSE}, do Sonnestra tự vẽ. Ảnh nhập chỉ có trong phiên này, tối đa ${IMPORT_MAX_SIDE}×${IMPORT_MAX_SIDE} px. Hãy kiểm tra giấy phép từng file trước khi dùng.`,
          `Built-in assets: ${ASSET_LICENSE}, drawn by Sonnestra. Imported images stay in this session and are limited to ${IMPORT_MAX_SIDE}×${IMPORT_MAX_SIDE} px. Check each file's licence before using it.`
        )}
      </p>
    </section>
  );
}

function Chip({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-3 py-1 text-xs transition ${active ? 'border-[#FF9F1C] bg-[#FF9F1C]/15 text-[#FF9F1C]' : 'border-white/10 text-[#CBD5E1] hover:border-white/30'}`}
    >
      {label}
    </button>
  );
}
