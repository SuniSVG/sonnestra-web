/**
 * Xuất ảnh: PNG của một khung, sprite sheet ngang của mọi khung. Phần pixel ghép và tạo buffer là hàm thuần.
 * Phần tải file (download) chỉ chạy trong trình duyệt.
 */
import { compositeFrame } from './document';
import type { PixelBuffer, PixelDocument } from './types';

export const EXPORT_MAX_SCALE = 16;

/** Sprite sheet: mọi khung đặt cạnh nhau theo chiều ngang, theo thứ tự timeline. */
export function buildSpriteSheet(doc: PixelDocument): { buf: PixelBuffer; width: number; height: number } {
  const n = doc.frames.length;
  const width = doc.width * n;
  const height = doc.height;
  const out = new Uint8ClampedArray(width * height * 4) as PixelBuffer;
  doc.frames.forEach((frame, index) => {
    const img = compositeFrame(doc, frame.id);
    const ox = index * doc.width;
    for (let y = 0; y < doc.height; y++) {
      const src = y * doc.width * 4;
      const dst = (y * width + ox) * 4;
      out.set(img.subarray(src, src + doc.width * 4), dst);
    }
  });
  return { buf: out, width, height };
}

/** Vẽ bộ đệm lên canvas, phóng to bằng nearest-neighbor để giữ cạnh pixel. Chỉ dùng trong trình duyệt. */
export function bufferToCanvas(buf: PixelBuffer, w: number, h: number, scale: number): HTMLCanvasElement {
  const small = document.createElement('canvas');
  small.width = w;
  small.height = h;
  const sctx = small.getContext('2d');
  if (!sctx) throw new Error('Trình duyệt không hỗ trợ canvas 2D');
  sctx.putImageData(new ImageData(buf, w, h), 0, 0);
  if (scale === 1) return small;
  const big = document.createElement('canvas');
  big.width = w * scale;
  big.height = h * scale;
  const bctx = big.getContext('2d');
  if (!bctx) throw new Error('Trình duyệt không hỗ trợ canvas 2D');
  bctx.imageSmoothingEnabled = false;
  bctx.drawImage(small, 0, 0, big.width, big.height);
  return big;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Không tạo được PNG'))), 'image/png');
  });
}

export function safeFileName(name: string): string {
  const cleaned = name.replace(/[\\/:*?"<>|\s]+/g, '-').replace(/^-+|-+$/g, '');
  return cleaned.slice(0, 60) || 'pixel';
}
