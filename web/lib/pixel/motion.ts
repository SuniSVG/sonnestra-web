/**
 * Preset chuyển động cho pixel art. Mỗi preset là danh sách bước; mỗi bước là một phép biến đổi
 * (dịch, co giãn, nhấp nháy màu) áp dụng lên mọi lớp của khung nguồn, rồi tạo thành khung mới.
 * Mọi phép đều dùng nearest-neighbor nên cạnh pixel không bị nhòe.
 */
import { addFrame, getCel, setCel, setFrameDuration } from './document';
import { createBuffer, resizeBuffer } from './raster';
import type { PixelBuffer, PixelDocument } from './types';
import { PIXEL_MAX_FRAMES } from './types';

export interface MotionStep {
  /** Dịch theo pixel. */
  dx?: number;
  dy?: number;
  /** Dịch theo tỉ lệ chiều rộng khung, dùng để trượt vào mà không phụ thuộc kích thước. */
  dxFrac?: number;
  /** Hệ số co giãn. 1 là giữ nguyên. Neo dưới giữa. */
  sx?: number;
  sy?: number;
  /** Đưa mọi pixel về màu trắng, giữ alpha. Dùng cho nhấp nháy. */
  tint?: boolean;
  /** Thời lượng khung, mili giây. */
  duration: number;
}

export type MotionPresetId = 'bob' | 'hop' | 'squash' | 'shake' | 'pulse' | 'flash' | 'slide_in' | 'turn';

export interface MotionPreset {
  id: MotionPresetId;
  name: { vi: string; en: string };
  hint: { vi: string; en: string };
  steps: MotionStep[];
}

export const MOTION_PRESETS: readonly MotionPreset[] = [
  {
    id: 'bob',
    name: { vi: 'Nhún nhẹ', en: 'Idle bob' },
    hint: { vi: 'Nhân vật đứng yên, thở nhẹ', en: 'Character standing idle, gentle breathing' },
    steps: [
      { dy: 0, duration: 120 },
      { dy: -1, duration: 120 },
      { dy: -2, duration: 120 },
      { dy: -1, duration: 120 },
    ],
  },
  {
    id: 'hop',
    name: { vi: 'Nhảy', en: 'Hop' },
    hint: { vi: 'Co người, bật lên, rồi tiếp đất', en: 'Crouch, jump, land' },
    steps: [
      { sx: 1.1, sy: 0.85, duration: 70 },
      { dy: -3, duration: 80 },
      { dy: -5, duration: 80 },
      { dy: -3, duration: 80 },
      { sx: 1.1, sy: 0.85, duration: 70 },
      { duration: 80 },
    ],
  },
  {
    id: 'squash',
    name: { vi: 'Co giãn', en: 'Squash & stretch' },
    hint: { vi: 'Nguyên lý hoạt hình cổ điển: nặng và nhẹ', en: 'Classic animation principle: weight and lightness' },
    steps: [
      { duration: 100 },
      { sx: 1.15, sy: 0.8, duration: 90 },
      { sx: 0.92, sy: 1.1, duration: 90 },
      { duration: 100 },
    ],
  },
  {
    id: 'shake',
    name: { vi: 'Rung', en: 'Shake' },
    hint: { vi: 'Va chạm, sợ hãi, lỗi hệ thống', en: 'Impact, fear, glitch' },
    steps: [
      { dx: -1, duration: 60 },
      { dx: 1, duration: 60 },
      { dx: -1, duration: 60 },
      { dx: 0, duration: 60 },
    ],
  },
  {
    id: 'pulse',
    name: { vi: 'Phồng', en: 'Pulse' },
    hint: { vi: 'Vật phẩm nhấn mạnh, nhịp tim', en: 'Emphasis on an item, heartbeat' },
    steps: [
      { duration: 120 },
      { sx: 1.25, sy: 1.25, duration: 120 },
      { duration: 120 },
    ],
  },
  {
    id: 'flash',
    name: { vi: 'Nháy trắng', en: 'White flash' },
    hint: { vi: 'Trúng đòn, nhặt được, hiệu ứng sáng', en: 'Hit, pickup, bright highlight' },
    steps: [
      { duration: 80 },
      { tint: true, duration: 80 },
      { duration: 80 },
    ],
  },
  {
    id: 'slide_in',
    name: { vi: 'Trượt vào', en: 'Slide in' },
    hint: { vi: 'Bước vào từ bên trái, dừng êm', en: 'Enter from the left and ease to a stop' },
    steps: [
      { dxFrac: -0.5, duration: 70 },
      { dxFrac: -0.25, duration: 70 },
      { dxFrac: -0.1, duration: 70 },
      { duration: 70 },
    ],
  },
  {
    id: 'turn',
    name: { vi: 'Quay mặt', en: 'Turn' },
    hint: { vi: 'Xoay ngang giả lập bằng co chiều rộng', en: 'Fake horizontal turn by squeezing width' },
    steps: [
      { duration: 90 },
      { sx: 0.5, duration: 90 },
      { sx: 0.15, duration: 90 },
      { sx: 0.5, duration: 90 },
      { duration: 90 },
    ],
  },
];

export function getMotionPreset(id: string): MotionPreset | undefined {
  return MOTION_PRESETS.find((p) => p.id === id);
}

/** Co giãn nearest-neighbor, neo dưới giữa. Kết quả có cùng kích thước khung, phần thừa bị cắt. */
export function scaleNearestBottom(src: PixelBuffer, w: number, h: number, sx: number, sy: number): PixelBuffer {
  const out = createBuffer(w, h);
  const ws = Math.max(1, Math.round(w * sx));
  const hs = Math.max(1, Math.round(h * sy));
  const ox = Math.floor((w - ws) / 2);
  const oy = h - hs;
  for (let y = 0; y < h; y++) {
    const v = y - oy;
    if (v < 0 || v >= hs) continue;
    const srcY = Math.min(h - 1, Math.floor((v * h) / hs));
    for (let x = 0; x < w; x++) {
      const u = x - ox;
      if (u < 0 || u >= ws) continue;
      const srcX = Math.min(w - 1, Math.floor((u * w) / ws));
      const si = (srcY * w + srcX) * 4;
      const di = (y * w + x) * 4;
      out[di] = src[si];
      out[di + 1] = src[si + 1];
      out[di + 2] = src[si + 2];
      out[di + 3] = src[si + 3];
    }
  }
  return out;
}

export function tintWhite(src: PixelBuffer): PixelBuffer {
  const out = src.slice() as PixelBuffer;
  for (let i = 0; i < out.length; i += 4) {
    if (out[i + 3] > 0) {
      out[i] = 255;
      out[i + 1] = 255;
      out[i + 2] = 255;
    }
  }
  return out;
}

/** Áp một bước lên một buffer. Luôn trả về bộ đệm mới, không sửa `src`. */
export function applyMotionStep(src: PixelBuffer, w: number, h: number, step: MotionStep): PixelBuffer {
  let out: PixelBuffer = src;
  const sx = step.sx ?? 1;
  const sy = step.sy ?? 1;
  if (sx !== 1 || sy !== 1) out = scaleNearestBottom(out, w, h, sx, sy);
  const dx = Math.round((step.dxFrac ?? 0) * w) + Math.round(step.dx ?? 0);
  const dy = Math.round(step.dy ?? 0);
  if (dx !== 0 || dy !== 0) out = resizeBuffer(out, w, h, w, h, dx, dy);
  if (step.tint) out = tintWhite(out);
  return out === src ? (src.slice() as PixelBuffer) : out;
}

export interface InsertMotionResult {
  doc: PixelDocument;
  /** Khung mới theo thứ tự. Rỗng nếu không thêm được. */
  frameIds: string[];
  /** Số khung bị bỏ vì chạm giới hạn. */
  skipped: number;
}

/**
 * Tạo khung chuyển động ngay sau khung `sourceFrameId`. Mỗi bước sinh một khung mới, nội dung là
 * mọi ô của khung nguồn đã qua phép biến đổi. Khung nguồn không đổi.
 */
export function insertMotionFrames(doc: PixelDocument, sourceFrameId: string, presetId: MotionPresetId): InsertMotionResult {
  const preset = getMotionPreset(presetId);
  if (!preset) throw new Error(`Không có preset chuyển động: ${presetId}`);
  const room = PIXEL_MAX_FRAMES - doc.frames.length;
  const steps = preset.steps.slice(0, Math.max(0, room));
  const skipped = preset.steps.length - steps.length;
  let cur = doc;
  let prev = sourceFrameId;
  const frameIds: string[] = [];

  for (const step of steps) {
    const r = addFrame(cur, prev);
    if (!r.frameId) break;
    cur = r.doc;
    for (const layer of doc.layers) {
      const srcBuf = getCel(doc, sourceFrameId, layer.id);
      if (!srcBuf) continue;
      cur = setCel(cur, r.frameId, layer.id, applyMotionStep(srcBuf, doc.width, doc.height, step));
    }
    cur = setFrameDuration(cur, r.frameId, step.duration);
    frameIds.push(r.frameId);
    prev = r.frameId;
  }

  return { doc: cur, frameIds, skipped };
}
