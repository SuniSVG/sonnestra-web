'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Upload, Download, RotateCcw } from 'lucide-react';

/**
 * Công cụ pixel hóa chạy hoàn toàn trên trình duyệt: không gửi ảnh lên máy chủ và không tốn credit.
 * Thu nhỏ bằng box filter (trung bình các điểm ảnh nguồn), không dùng bilinear.
 */

const GRID_MAX = 512; // cạnh lưới tối đa để giữ máy mượt
const SOURCE_MAX = 2048; // ảnh gốc được thu về cạnh này trước khi xử lý
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const DISPLAY_MAX = 520; // cạnh hiển thị tối đa của khung xem trước

type Mode = 'General' | 'Palette';
const DEFAULTS = { pixelSize: 1, brightness: 0, contrast: 0, saturation: 0, colors: 16 };

interface Grid {
  w: number;
  h: number;
  data: Uint8ClampedArray; // RGBA
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

/** Đọc ảnh gốc vào canvas, thu về SOURCE_MAX để xử lý nhanh. */
function imageToSource(img: HTMLImageElement): { w: number; h: number; data: Uint8ClampedArray } {
  const scale = Math.min(1, SOURCE_MAX / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Trình duyệt không hỗ trợ canvas.');
  ctx.drawImage(img, 0, 0, w, h);
  return { w, h, data: ctx.getImageData(0, 0, w, h).data };
}

/** Lưới pixel: mỗi ô là trung bình (box filter) của các điểm ảnh gốc nằm trong ô đó. */
function buildGrid(src: { w: number; h: number; data: Uint8ClampedArray }, pixelSize: number): Grid {
  const block = Math.max(1, pixelSize);
  let w = Math.max(1, Math.round(src.w / block));
  let h = Math.max(1, Math.round(src.h / block));
  if (w > GRID_MAX || h > GRID_MAX) {
    const k = Math.max(w / GRID_MAX, h / GRID_MAX);
    w = Math.max(1, Math.round(w / k));
    h = Math.max(1, Math.round(h / k));
  }
  const data = new Uint8ClampedArray(w * h * 4);
  const sx = src.w / w;
  const sy = src.h / h;
  for (let y = 0; y < h; y++) {
    const y0 = Math.floor(y * sy);
    const y1 = Math.max(y0 + 1, Math.floor((y + 1) * sy));
    for (let x = 0; x < w; x++) {
      const x0 = Math.floor(x * sx);
      const x1 = Math.max(x0 + 1, Math.floor((x + 1) * sx));
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      for (let yy = y0; yy < y1 && yy < src.h; yy++) {
        for (let xx = x0; xx < x1 && xx < src.w; xx++) {
          const i = (yy * src.w + xx) * 4;
          r += src.data[i];
          g += src.data[i + 1];
          b += src.data[i + 2];
          a += src.data[i + 3];
          n++;
        }
      }
      const o = (y * w + x) * 4;
      data[o] = r / n;
      data[o + 1] = g / n;
      data[o + 2] = b / n;
      data[o + 3] = a / n;
    }
  }
  return { w, h, data };
}

/** Độ sáng, tương phản, bão hòa (mỗi giá trị -100..100). Trả về bản sao, không đổi lưới gốc. */
function adjust(grid: Grid, brightness: number, contrast: number, saturation: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(grid.data);
  const bAdd = brightness * 2.55;
  const c = contrast * 2.55;
  const cf = (259 * (c + 255)) / (255 * (259 - c));
  const sf = 1 + saturation / 100;
  for (let i = 0; i < out.length; i += 4) {
    let r = out[i] + bAdd;
    let g = out[i + 1] + bAdd;
    let b = out[i + 2] + bAdd;
    r = cf * (r - 128) + 128;
    g = cf * (g - 128) + 128;
    b = cf * (b - 128) + 128;
    const gray = 0.3 * r + 0.59 * g + 0.11 * b;
    r = gray + (r - gray) * sf;
    g = gray + (g - gray) * sf;
    b = gray + (b - gray) * sf;
    out[i] = clamp(r, 0, 255);
    out[i + 1] = clamp(g, 0, 255);
    out[i + 2] = clamp(b, 0, 255);
  }
  return out;
}

/** Giảm bảng màu bằng k-means trên các điểm ảnh không trong suốt. */
function reducePalette(data: Uint8ClampedArray, colors: number): Uint8ClampedArray {
  const idx: number[] = [];
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 0) idx.push(i);
  if (idx.length === 0) return data;
  const k = Math.min(colors, idx.length);
  // Khởi tạo tâm cụm đều theo thứ tự điểm ảnh để kết quả ổn định.
  const cent: number[][] = [];
  for (let c = 0; c < k; c++) {
    const i = idx[Math.floor((c * idx.length) / k)];
    cent.push([data[i], data[i + 1], data[i + 2]]);
  }
  const assign = new Uint16Array(idx.length);
  for (let iter = 0; iter < 8; iter++) {
    const sum = cent.map(() => [0, 0, 0, 0]);
    for (let p = 0; p < idx.length; p++) {
      const i = idx[p];
      let best = 0, bestD = Infinity;
      for (let c = 0; c < k; c++) {
        const dr = data[i] - cent[c][0], dg = data[i + 1] - cent[c][1], db = data[i + 2] - cent[c][2];
        const d = dr * dr + dg * dg + db * db;
        if (d < bestD) { bestD = d; best = c; }
      }
      assign[p] = best;
      sum[best][0] += data[i]; sum[best][1] += data[i + 1]; sum[best][2] += data[i + 2]; sum[best][3]++;
    }
    for (let c = 0; c < k; c++) {
      if (sum[c][3] > 0) cent[c] = [sum[c][0] / sum[c][3], sum[c][1] / sum[c][3], sum[c][2] / sum[c][3]];
    }
  }
  const out = new Uint8ClampedArray(data);
  for (let p = 0; p < idx.length; p++) {
    const i = idx[p];
    const c = cent[assign[p]];
    out[i] = c[0]; out[i + 1] = c[1]; out[i + 2] = c[2];
  }
  return out;
}

function drawGrid(canvas: HTMLCanvasElement, w: number, h: number, data: Uint8ClampedArray, displayMax: number) {
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const offCtx = off.getContext('2d');
  if (!offCtx) return;
  offCtx.putImageData(new ImageData(data as Uint8ClampedArray<ArrayBuffer>, w, h), 0, 0);
  const scale = Math.max(1, Math.floor(displayMax / Math.max(w, h)));
  const dw = w * scale;
  const dh = h * scale;
  canvas.width = dw;
  canvas.height = dh;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, dw, dh);
  ctx.drawImage(off, 0, 0, dw, dh);
}

function Slider({ label, value, min, max, onChange, onReset }: {
  label: string; value: number; min: number; max: number; onChange: (v: number) => void; onReset: () => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between font-mono text-sm text-[#333]" onDoubleClick={onReset}>
        <span>{label}</span>
        <span className="w-12 text-right">{value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[#0E7C9A] cursor-pointer"
      />
    </div>
  );
}

export default function PixelTool() {
  const router = useRouter();
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>('General');
  const [pixelSize, setPixelSize] = useState(DEFAULTS.pixelSize);
  const [brightness, setBrightness] = useState(DEFAULTS.brightness);
  const [contrast, setContrast] = useState(DEFAULTS.contrast);
  const [saturation, setSaturation] = useState(DEFAULTS.saturation);
  const [colors, setColors] = useState(DEFAULTS.colors);
  const [dragging, setDragging] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const source = useMemo(() => (image ? imageToSource(image) : null), [image]);
  const grid = useMemo(() => (source ? buildGrid(source, pixelSize) : null), [source, pixelSize]);
  const processed = useMemo(() => {
    if (!grid) return null;
    let d = adjust(grid, brightness, contrast, saturation);
    if (mode === 'Palette') d = reducePalette(d, colors);
    return d;
  }, [grid, brightness, contrast, saturation, mode, colors]);

  useEffect(() => {
    if (!grid || !processed || !canvasRef.current) return;
    drawGrid(canvasRef.current, grid.w, grid.h, processed, DISPLAY_MAX);
  }, [grid, processed]);

  const loadFile = (file: File) => {
    setError(null);
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
      setError('Chỉ nhận PNG, JPEG, WebP hoặc GIF.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError('Ảnh vượt quá 10 MB.');
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setImage(img);
      setFileName(file.name);
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      setError('Không đọc được ảnh.');
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const resetAll = () => {
    setPixelSize(DEFAULTS.pixelSize);
    setBrightness(DEFAULTS.brightness);
    setContrast(DEFAULTS.contrast);
    setSaturation(DEFAULTS.saturation);
    setColors(DEFAULTS.colors);
  };

  const download = () => {
    if (!grid || !processed) return;
    const off = document.createElement('canvas');
    const scale = Math.max(1, Math.floor(1024 / Math.max(grid.w, grid.h)));
    off.width = grid.w * scale;
    off.height = grid.h * scale;
    drawGrid(off, grid.w, grid.h, processed, off.width);
    off.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `pixel_${(fileName || 'image').replace(/\.[^.]+$/, '')}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }, 'image/png');
  };

  const sizeLabel = grid ? `${grid.w}px - ${grid.h}px (${(grid.w * grid.h).toLocaleString('vi-VN')} px)` : '';

  return (
    <div className="min-h-screen bg-white text-[#111] font-mono">
      <div className="max-w-5xl mx-auto px-4 py-6">
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center gap-2 border border-black px-4 py-2 text-sm bg-white hover:bg-[#f2f2f2]"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <div className="max-w-[880px] mx-auto mt-8">
          <div
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const f = e.dataTransfer.files?.[0];
              if (f) loadFile(f);
            }}
            onClick={() => fileRef.current?.click()}
            className={`border-2 border-dashed cursor-pointer text-center py-6 transition-colors ${dragging ? 'border-[#0E7C9A] bg-[#eef8fa]' : 'border-[#999]'}`}
          >
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) loadFile(f); e.target.value = ''; }}
            />
            <span className="inline-flex items-center gap-2 text-sm">
              <Upload className="w-4 h-4 text-[#0E7C9A]" />
              <span className="text-[#0E7C9A]">Click to upload</span> or drag and drop
            </span>
            {fileName && <p className="mt-2 text-xs text-[#666]">{fileName}</p>}
          </div>
          {error && <p className="mt-2 text-sm text-red-700">{error}</p>}

          <div className="mt-8 flex gap-0">
            {(['General', 'Palette'] as Mode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`px-6 py-2 text-white text-sm font-bold ${mode === m ? 'bg-[#0E7C9A]' : 'bg-[#7aa9b5] hover:bg-[#0E7C9A]'}`}
              >
                {m}
              </button>
            ))}
          </div>
          <div className="h-[3px] bg-black" />

          <div className="mt-6 space-y-5">
            <div>
              <p className="text-sm text-[#555] mb-2">Reset Sliders</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={resetAll} className="border border-black px-5 py-2 text-sm bg-white hover:bg-[#f2f2f2]">Reset All</button>
                <button type="button" onClick={() => setPixelSize(DEFAULTS.pixelSize)} className="border border-black px-3 py-2 text-sm bg-white hover:bg-[#f2f2f2]">PS</button>
                <button type="button" onClick={() => setBrightness(DEFAULTS.brightness)} className="border border-black px-3 py-2 text-sm bg-white hover:bg-[#f2f2f2]">BR</button>
                <button type="button" onClick={() => setContrast(DEFAULTS.contrast)} className="border border-black px-3 py-2 text-sm bg-white hover:bg-[#f2f2f2]">CT</button>
                <button type="button" onClick={() => setSaturation(DEFAULTS.saturation)} className="border border-black px-3 py-2 text-sm bg-white hover:bg-[#f2f2f2]">SN</button>
              </div>
            </div>

            <Slider label="Pixel Size" value={pixelSize} min={1} max={64} onChange={setPixelSize} onReset={() => setPixelSize(DEFAULTS.pixelSize)} />
            <Slider label="Brightness" value={brightness} min={-100} max={100} onChange={setBrightness} onReset={() => setBrightness(DEFAULTS.brightness)} />
            <Slider label="Contrast" value={contrast} min={-100} max={100} onChange={setContrast} onReset={() => setContrast(DEFAULTS.contrast)} />
            <Slider label="Saturation" value={saturation} min={-100} max={100} onChange={setSaturation} onReset={() => setSaturation(DEFAULTS.saturation)} />
            {mode === 'Palette' && (
              <Slider label="Colors" value={colors} min={2} max={32} onChange={setColors} onReset={() => setColors(DEFAULTS.colors)} />
            )}
          </div>

          <div className="mt-10 text-center">
            {grid ? (
              <>
                <p className="font-bold text-sm mb-4">{sizeLabel}</p>
                <div className="inline-block border border-black p-3 bg-[#f5f5f5] max-w-full overflow-auto" style={{ backgroundImage: 'linear-gradient(45deg,#e5e5e5 25%,transparent 25%),linear-gradient(-45deg,#e5e5e5 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#e5e5e5 75%),linear-gradient(-45deg,transparent 75%,#e5e5e5 75%)', backgroundSize: '16px 16px' }}>
                  <canvas ref={canvasRef} className="block max-w-full h-auto" style={{ imageRendering: 'pixelated' }} />
                </div>
                <div className="mt-6 flex justify-center gap-3">
                  <button type="button" onClick={download} className="inline-flex items-center gap-2 bg-[#0E7C9A] hover:bg-[#0a6378] text-white px-6 py-2.5 text-sm font-bold">
                    <Download className="w-4 h-4" /> Download PNG
                  </button>
                  <button type="button" onClick={resetAll} className="inline-flex items-center gap-2 border border-black px-5 py-2.5 text-sm bg-white hover:bg-[#f2f2f2]">
                    <RotateCcw className="w-4 h-4" /> Reset
                  </button>
                </div>
              </>
            ) : (
              <p className="text-sm text-[#777] py-16">Tải ảnh lên để xem trước pixel.</p>
            )}
          </div>
          <p className="mt-10 text-xs text-[#777] text-center">Xử lý hoàn toàn trên trình duyệt của bạn. Ảnh không được gửi lên máy chủ.</p>
        </div>
      </div>
    </div>
  );
}
