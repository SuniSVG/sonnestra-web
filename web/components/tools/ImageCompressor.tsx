'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { Download, ImageDown, Lock, Trash2, Upload } from 'lucide-react';
import { pick } from '@/lib/i18n/pick';

type OutFormat = 'webp' | 'jpeg' | 'png';
const FORMAT_MIME: Record<OutFormat, string> = { webp: 'image/webp', jpeg: 'image/jpeg', png: 'image/png' };
const FORMAT_EXT: Record<OutFormat, string> = { webp: 'webp', jpeg: 'jpg', png: 'png' };

const MAX_FILES = 20;
const MAX_FILE_BYTES = 30 * 1024 * 1024;

interface Item {
  id: string;
  name: string;
  originalBytes: number;
  file: File;
  status: 'pending' | 'done' | 'error';
  outBlob?: Blob;
  outUrl?: string;
  outName?: string;
  outBytes?: number;
  error?: string;
}

/** Đọc ảnh vào canvas. Dùng createImageBitmap khi có, nếu không thì dùng thẻ img. */
async function loadBitmap(file: File): Promise<{ width: number; height: number; draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; close: () => void }> {
  if (typeof createImageBitmap === 'function') {
    const bmp = await createImageBitmap(file);
    return {
      width: bmp.width,
      height: bmp.height,
      draw: (ctx, w, h) => ctx.drawImage(bmp, 0, 0, w, h),
      close: () => bmp.close(),
    };
  }
  const url = URL.createObjectURL(file);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('decode'));
    el.src = url;
  });
  return {
    width: img.naturalWidth,
    height: img.naturalHeight,
    draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
    close: () => URL.revokeObjectURL(url),
  };
}

/** Nén, đổi định dạng và thu nhỏ ảnh ngay trên trình duyệt. Không có bước tải lên máy chủ. */
async function compress(file: File, format: OutFormat, quality: number, maxSide: number): Promise<Blob> {
  const src = await loadBitmap(file);
  try {
    const scale = maxSide > 0 ? Math.min(1, maxSide / Math.max(src.width, src.height)) : 1;
    const w = Math.max(1, Math.round(src.width * scale));
    const h = Math.max(1, Math.round(src.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas');
    // JPEG không có nền trong suốt, nên tô nền trắng trước khi vẽ
    if (format === 'jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
    }
    src.draw(ctx, w, h);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, FORMAT_MIME[format], format === 'png' ? undefined : quality)
    );
    if (!blob) throw new Error('encode');
    return blob;
  } finally {
    src.close();
  }
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

export default function ImageCompressor() {
  const locale = useLocale();
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));

  const [items, setItems] = useState<Item[]>([]);
  const [format, setFormat] = useState<OutFormat>('webp');
  const [quality, setQuality] = useState(80);
  const [maxSide, setMaxSide] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const runId = useRef(0);

  // Thu hồi các đường dẫn tạm khi rời trang
  const itemsRef = useRef<Item[]>([]);
  itemsRef.current = items;
  useEffect(() => {
    return () => {
      itemsRef.current.forEach((it) => it.outUrl && URL.revokeObjectURL(it.outUrl));
    };
  }, []);

  const totals = useMemo(() => {
    const done = items.filter((i) => i.status === 'done');
    const before = done.reduce((s, i) => s + i.originalBytes, 0);
    const after = done.reduce((s, i) => s + (i.outBytes ?? 0), 0);
    return { count: done.length, before, after };
  }, [items]);

  const addFiles = (list: FileList | File[]) => {
    const files = Array.from(list);
    setMessage(null);
    const valid: File[] = [];
    for (const f of files) {
      if (!f.type.startsWith('image/')) {
        setMessage(v('Chỉ nhận file ảnh (JPG, PNG, WEBP, GIF).', 'Only image files are accepted (JPG, PNG, WEBP, GIF).'));
        continue;
      }
      if (f.size > MAX_FILE_BYTES) {
        setMessage(v('Mỗi ảnh tối đa 30 MB.', 'Each image must be 30 MB or smaller.'));
        continue;
      }
      valid.push(f);
    }
    setItems((prev) => {
      const room = Math.max(0, MAX_FILES - prev.length);
      if (valid.length > room) setMessage(v(`Tối đa ${MAX_FILES} ảnh mỗi lần.`, `Up to ${MAX_FILES} images at a time.`));
      const added: Item[] = valid.slice(0, room).map((f) => ({
        id: `${f.name}-${f.size}-${Math.random().toString(36).slice(2, 8)}`,
        name: f.name,
        originalBytes: f.size,
        file: f,
        status: 'pending',
      }));
      return [...prev, ...added];
    });
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target?.outUrl) URL.revokeObjectURL(target.outUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const clearAll = () => {
    items.forEach((i) => i.outUrl && URL.revokeObjectURL(i.outUrl));
    setItems([]);
    setMessage(null);
  };

  const runAll = async () => {
    if (items.length === 0 || busy) return;
    const current = ++runId.current;
    setBusy(true);
    setMessage(null);
    const ext = FORMAT_EXT[format];
    for (const item of items) {
      let next: Partial<Item>;
      try {
        const blob = await compress(item.file, format, quality / 100, maxSide);
        const base = item.name.replace(/\.[^.]+$/, '') || 'image';
        next = {
          status: 'done',
          outBlob: blob,
          outUrl: URL.createObjectURL(blob),
          outName: `${base}-compressed.${ext}`,
          outBytes: blob.size,
          error: undefined,
        };
      } catch {
        next = { status: 'error', error: v('Không đọc được ảnh này.', 'This image could not be read.') };
      }
      // Bỏ kết quả cũ nếu người dùng đã chạy lại với tùy chọn khác
      if (current !== runId.current) {
        if (next.outUrl) URL.revokeObjectURL(next.outUrl);
        return;
      }
      setItems((prev) =>
        prev.map((it) => {
          if (it.id !== item.id) return it;
          if (it.outUrl && next.outUrl !== it.outUrl) URL.revokeObjectURL(it.outUrl);
          return { ...it, ...next };
        })
      );
    }
    setBusy(false);
  };

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files);
  };

  return (
    <section className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
      <div className="glass rounded-3xl p-5 sm:p-7">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
          }}
          className={`cursor-pointer rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
            dragOver ? 'border-[#FF9F1C] bg-[#FF9F1C]/10' : 'border-[#26324D] hover:border-[#FF9F1C]/60'
          }`}
        >
          <Upload className="w-8 h-8 mx-auto text-[#FF9F1C]" />
          <p className="mt-3 font-semibold text-[#F8FAFC]">
            {v('Kéo ảnh vào đây hoặc bấm để chọn', 'Drop images here or click to choose')}
          </p>
          <p className="mt-1 text-xs text-[#94A3B8]">
            {v(`Tối đa ${MAX_FILES} ảnh, mỗi ảnh 30 MB. JPG, PNG, WEBP, GIF.`, `Up to ${MAX_FILES} images, 30 MB each. JPG, PNG, WEBP, GIF.`)}
          </p>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files) addFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </div>

        <p className="mt-4 flex items-center gap-2 text-xs text-[#94A3B8]">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          {v('Ảnh được xử lý ngay trên máy bạn và không được tải lên máy chủ.', 'Images are processed on your device and are never uploaded to our servers.')}
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <label className="text-sm text-[#CBD5E1]">
            {v('Định dạng xuất', 'Output format')}
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as OutFormat)}
              className="mt-1 w-full rounded-xl bg-[#0B1220] border border-[#26324D] px-3 py-2 text-[#F8FAFC]"
            >
              <option value="webp">WEBP ({v('nhỏ nhất', 'smallest')})</option>
              <option value="jpeg">JPG</option>
              <option value="png">PNG ({v('không mất chất lượng', 'lossless')})</option>
            </select>
          </label>
          <label className="text-sm text-[#CBD5E1]">
            {v('Chất lượng', 'Quality')}: {format === 'png' ? '—' : `${quality}%`}
            <input
              type="range"
              min={40}
              max={100}
              step={5}
              value={quality}
              disabled={format === 'png'}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="mt-3 w-full accent-[#FF9F1C] disabled:opacity-40"
            />
          </label>
          <label className="text-sm text-[#CBD5E1]">
            {v('Kích thước cạnh dài nhất', 'Longest side')}
            <select
              value={maxSide}
              onChange={(e) => setMaxSide(Number(e.target.value))}
              className="mt-1 w-full rounded-xl bg-[#0B1220] border border-[#26324D] px-3 py-2 text-[#F8FAFC]"
            >
              <option value={0}>{v('Giữ nguyên', 'Keep original')}</option>
              <option value={2048}>2048 px</option>
              <option value={1280}>1280 px</option>
              <option value={800}>800 px</option>
            </select>
          </label>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={runAll}
            disabled={items.length === 0 || busy}
            className="inline-flex items-center gap-2 rounded-full bg-[#FF9F1C] px-5 py-2.5 text-sm font-bold text-[#0B1220] disabled:opacity-40"
          >
            <ImageDown className="w-4 h-4" />
            {busy ? v('Đang xử lý...', 'Processing...') : v('Nén ảnh', 'Compress images')}
          </button>
          {items.length > 0 && (
            <button type="button" onClick={clearAll} className="inline-flex items-center gap-2 rounded-full border border-[#26324D] px-4 py-2.5 text-sm text-[#CBD5E1] hover:text-[#F8FAFC]">
              <Trash2 className="w-4 h-4" />
              {v('Xóa tất cả', 'Clear all')}
            </button>
          )}
        </div>

        {message && <p role="alert" className="mt-4 text-sm text-[#FCA5A5]">{message}</p>}

        {totals.count > 0 && (
          <p className="mt-5 text-sm text-[#6EE7B7]">
            {v('Đã xử lý', 'Processed')} {totals.count}: {formatBytes(totals.before)} → {formatBytes(totals.after)}
            {totals.before > 0 && ` (${v('giảm', 'saved')} ${Math.max(0, Math.round((1 - totals.after / totals.before) * 100))}%)`}
          </p>
        )}

        {items.length > 0 && (
          <ul className="mt-5 divide-y divide-[#26324D]">
            {items.map((it) => (
              <li key={it.id} className="py-3 flex items-center gap-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-[#F8FAFC]">{it.name}</p>
                  <p className="text-xs text-[#94A3B8]">
                    {formatBytes(it.originalBytes)}
                    {it.status === 'done' && it.outBytes !== undefined && (
                      <>
                        {' → '}
                        <span className={it.outBytes < it.originalBytes ? 'text-[#6EE7B7]' : 'text-[#FCD34D]'}>{formatBytes(it.outBytes)}</span>
                        {it.outBytes >= it.originalBytes && ` · ${v('ảnh gốc đã nhỏ hơn, có thể giữ bản gốc', 'original is already smaller; keep the original')}`}
                      </>
                    )}
                    {it.status === 'error' && <span className="text-[#FCA5A5]"> · {it.error}</span>}
                  </p>
                </div>
                {it.status === 'done' && it.outUrl && (
                  <a
                    href={it.outUrl}
                    download={it.outName}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#26324D] px-3 py-1.5 text-xs text-[#F8FAFC] hover:border-[#FF9F1C]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {v('Tải về', 'Download')}
                  </a>
                )}
                <button type="button" onClick={() => removeItem(it.id)} aria-label={v('Xóa ảnh', 'Remove image')} className="text-[#94A3B8] hover:text-[#FCA5A5]">
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
