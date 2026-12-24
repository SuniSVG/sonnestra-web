/**
 * Các phép vẽ trên bộ đệm điểm ảnh. Hàm thuần: không đụng DOM, không đụng React, nên kiểm thử được bằng Node.
 * Mọi phép ghi đều thay đổi trực tiếp `buf`, người gọi phải tự sao chép nếu không muốn đổi bản gốc.
 */
import type { PixelBuffer, Rgba } from './types';

export const TRANSPARENT: Rgba = [0, 0, 0, 0];

export function createBuffer(w: number, h: number): PixelBuffer {
  return new Uint8ClampedArray(w * h * 4);
}

export function inBounds(w: number, h: number, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < w && y < h;
}

export function getPixel(buf: PixelBuffer, w: number, x: number, y: number): Rgba {
  const i = (y * w + x) * 4;
  return [buf[i], buf[i + 1], buf[i + 2], buf[i + 3]];
}

export function putPixel(buf: PixelBuffer, w: number, h: number, x: number, y: number, c: Rgba): void {
  if (!inBounds(w, h, x, y)) return;
  const i = (y * w + x) * 4;
  buf[i] = c[0];
  buf[i + 1] = c[1];
  buf[i + 2] = c[2];
  buf[i + 3] = c[3];
}

export function sameColor(a: Rgba, b: Rgba): boolean {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];
}

/** Đường thẳng Bresenham, gồm cả hai đầu mút. */
export function drawLine(buf: PixelBuffer, w: number, h: number, x0: number, y0: number, x1: number, y1: number, c: Rgba): void {
  const dx = Math.abs(x1 - x0);
  const sx = x0 < x1 ? 1 : -1;
  const dy = -Math.abs(y1 - y0);
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    putPixel(buf, w, h, x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

/** Hình chữ nhật từ hai góc bất kỳ. Nếu `filled` là false chỉ vẽ viền. */
export function drawRect(
  buf: PixelBuffer, w: number, h: number,
  x0: number, y0: number, x1: number, y1: number,
  c: Rgba, filled: boolean,
): void {
  const left = Math.min(x0, x1);
  const right = Math.max(x0, x1);
  const top = Math.min(y0, y1);
  const bottom = Math.max(y0, y1);
  if (filled) {
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) putPixel(buf, w, h, x, y, c);
    }
    return;
  }
  drawLine(buf, w, h, left, top, right, top, c);
  drawLine(buf, w, h, left, bottom, right, bottom, c);
  drawLine(buf, w, h, left, top, left, bottom, c);
  drawLine(buf, w, h, right, top, right, bottom, c);
}

/**
 * Tô loang (flood fill) bốn hướng từ một điểm, thay vùng có cùng màu với điểm đó.
 * Trả về số điểm đã đổi màu, để người gọi biết có cần ghi lịch sử hay không.
 */
export function floodFill(buf: PixelBuffer, w: number, h: number, x: number, y: number, c: Rgba): number {
  if (!inBounds(w, h, x, y)) return 0;
  const target = getPixel(buf, w, x, y);
  if (sameColor(target, c)) return 0;
  const stack: number[] = [x, y];
  let changed = 0;
  while (stack.length) {
    const py = stack.pop() as number;
    const px = stack.pop() as number;
    if (!inBounds(w, h, px, py)) continue;
    if (!sameColor(getPixel(buf, w, px, py), target)) continue;
    putPixel(buf, w, h, px, py, c);
    changed++;
    stack.push(px + 1, py, px - 1, py, px, py + 1, px, py - 1);
  }
  return changed;
}

export interface CompositeInput {
  buf: PixelBuffer;
  /** 0 đến 1. */
  opacity: number;
}

/**
 * Ghép nhiều lớp theo kiểu "over" (lớp trên đè lên lớp dưới, có tính alpha).
 * `layers` xếp từ dưới lên trên. Trả về bộ đệm mới, không đụng các đầu vào.
 */
export function compositeLayers(w: number, h: number, layers: CompositeInput[]): PixelBuffer {
  const out = createBuffer(w, h);
  for (const layer of layers) {
    const op = Math.min(1, Math.max(0, layer.opacity));
    if (op <= 0) continue;
    const src = layer.buf;
    for (let i = 0; i < out.length; i += 4) {
      const sa = (src[i + 3] / 255) * op;
      if (sa === 0) continue;
      const da = out[i + 3] / 255;
      const oa = sa + da * (1 - sa);
      if (oa === 0) continue;
      out[i] = (src[i] * sa + out[i] * da * (1 - sa)) / oa;
      out[i + 1] = (src[i + 1] * sa + out[i + 1] * da * (1 - sa)) / oa;
      out[i + 2] = (src[i + 2] * sa + out[i + 2] * da * (1 - sa)) / oa;
      out[i + 3] = oa * 255;
    }
  }
  return out;
}

/** Đổi kích thước bộ đệm: giữ nội dung tại (offX, offY) trong khung mới, phần thừa bị cắt, phần thiếu trong suốt. */
export function resizeBuffer(
  buf: PixelBuffer, w: number, h: number, nw: number, nh: number, offX: number, offY: number,
): PixelBuffer {
  const out = createBuffer(nw, nh);
  for (let y = 0; y < h; y++) {
    const ny = y + offY;
    if (ny < 0 || ny >= nh) continue;
    for (let x = 0; x < w; x++) {
      const nx = x + offX;
      if (nx < 0 || nx >= nw) continue;
      const si = (y * w + x) * 4;
      const di = (ny * nw + nx) * 4;
      out[di] = buf[si];
      out[di + 1] = buf[si + 1];
      out[di + 2] = buf[si + 2];
      out[di + 3] = buf[si + 3];
    }
  }
  return out;
}

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

export function isHexColor(hex: string): boolean {
  return HEX_RE.test(hex);
}

export function hexToRgba(hex: string, alpha = 255): Rgba {
  if (!isHexColor(hex)) throw new Error(`Màu không hợp lệ: ${hex}`);
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
    alpha,
  ];
}

export function rgbaToHex(c: Rgba): string {
  const to = (n: number) => n.toString(16).padStart(2, '0').toUpperCase();
  return `#${to(c[0])}${to(c[1])}${to(c[2])}`;
}

/** Bộ đệm có thay đổi so với bản gốc không. Dùng để bỏ qua các nét vẽ không làm gì. */
export function bufferChanged(a: PixelBuffer, b: PixelBuffer): boolean {
  if (a.length !== b.length) return true;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return true;
  }
  return false;
}

const CHECKER_A: readonly [number, number, number] = [30, 41, 59]; // #1E293B
const CHECKER_B: readonly [number, number, number] = [15, 23, 42]; // #0F172A

/**
 * Trải phần trong suốt lên nền caro, tính theo từng điểm ảnh. Ô caro nằm đúng trên lưới pixel
 * nên luôn thẳng hàng với mọi mức phóng to. Chỉ dùng để hiển thị, không ghi vào dữ liệu.
 */
export function flattenOverChecker(buf: PixelBuffer, w: number, h: number): PixelBuffer {
  const out = createBuffer(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const bg = (x + y) % 2 === 0 ? CHECKER_A : CHECKER_B;
      const a = buf[i + 3] / 255;
      out[i] = buf[i] * a + bg[0] * (1 - a);
      out[i + 1] = buf[i + 1] * a + bg[1] * (1 - a);
      out[i + 2] = buf[i + 2] * a + bg[2] * (1 - a);
      out[i + 3] = 255;
    }
  }
  return out;
}
