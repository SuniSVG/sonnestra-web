/**
 * Lưu và mở dự án Pixel Forge dưới dạng JSON (.pixel.json). Pixel được mã hóa base64.
 * Khi mở file, mọi trường đều được kiểm tra trước khi dựng lại tài liệu, vì file có thể đến từ bên ngoài.
 */
import { z } from 'zod';
import {
  PIXEL_MAX_DURATION_MS,
  PIXEL_MAX_FRAMES,
  PIXEL_MAX_LAYERS,
  PIXEL_MAX_PALETTE,
  PIXEL_MAX_SIZE,
  PIXEL_MIN_DURATION_MS,
  PIXEL_MIN_SIZE,
  type PixelBuffer,
  type PixelDocument,
} from './types';
import { isHexColor } from './raster';

export const PIXEL_FILE_FORMAT = 'sonnestra-pixel';
export const PIXEL_FILE_VERSION = 1;

const layerSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().max(64),
  visible: z.boolean(),
  locked: z.boolean(),
  opacity: z.number().min(0).max(1),
});

const frameSchema = z.object({
  id: z.string().min(1).max(64),
  duration: z.number().min(PIXEL_MIN_DURATION_MS).max(PIXEL_MAX_DURATION_MS),
});

const projectSchema = z.object({
  format: z.literal(PIXEL_FILE_FORMAT),
  version: z.literal(PIXEL_FILE_VERSION),
  name: z.string().max(120),
  width: z.number().int().min(PIXEL_MIN_SIZE).max(PIXEL_MAX_SIZE),
  height: z.number().int().min(PIXEL_MIN_SIZE).max(PIXEL_MAX_SIZE),
  palette: z.array(z.string()).max(PIXEL_MAX_PALETTE),
  layers: z.array(layerSchema).min(1).max(PIXEL_MAX_LAYERS),
  frames: z.array(frameSchema).min(1).max(PIXEL_MAX_FRAMES),
  cels: z.record(z.string(), z.string()),
});

export type PixelProjectFile = z.infer<typeof projectSchema>;

/** Base64 không dùng Buffer (chạy được trên trình duyệt), chia đoạn để không vượt giới hạn tham số của fromCharCode. */
export function bytesToBase64(bytes: Uint8ClampedArray): string {
  let s = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    s += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk) as unknown as number[]);
  }
  return btoa(s);
}

export function base64ToBytes(b64: string): PixelBuffer {
  const bin = atob(b64);
  const out = new Uint8ClampedArray(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function serializeProject(doc: PixelDocument): PixelProjectFile {
  const cels: Record<string, string> = {};
  for (const [key, buf] of Object.entries(doc.cels)) cels[key] = bytesToBase64(buf);
  return {
    format: PIXEL_FILE_FORMAT,
    version: PIXEL_FILE_VERSION,
    name: doc.name,
    width: doc.width,
    height: doc.height,
    palette: doc.palette,
    layers: doc.layers,
    frames: doc.frames,
    cels,
  };
}

/** Dựng tài liệu từ JSON đã được đọc. Ném lỗi có thông điệp rõ nếu file không đúng định dạng. */
export function parseProject(json: unknown): PixelDocument {
  const parsed = projectSchema.safeParse(json);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw new Error(`File dự án không hợp lệ: ${first?.path.join('.') || 'gốc'} (${first?.message ?? 'sai định dạng'})`);
  }
  const p = parsed.data;
  const palette = p.palette.map((c) => c.toUpperCase());
  if (!palette.every(isHexColor)) throw new Error('File dự án không hợp lệ: bảng màu có mã màu sai');

  const layerIds = new Set(p.layers.map((l) => l.id));
  const frameIds = new Set(p.frames.map((f) => f.id));
  if (layerIds.size !== p.layers.length || frameIds.size !== p.frames.length) {
    throw new Error('File dự án không hợp lệ: mã lớp hoặc khung bị trùng');
  }

  const expected = p.width * p.height * 4;
  const cels: Record<string, PixelBuffer> = {};
  for (const [key, b64] of Object.entries(p.cels)) {
    const [fId, lId, ...rest] = key.split('|');
    if (rest.length || !frameIds.has(fId) || !layerIds.has(lId)) {
      throw new Error(`File dự án không hợp lệ: ô "${key}" trỏ tới lớp hoặc khung không tồn tại`);
    }
    const buf = base64ToBytes(b64);
    if (buf.length !== expected) throw new Error(`File dự án không hợp lệ: dữ liệu ô "${key}" sai kích thước`);
    cels[key] = buf;
  }

  return {
    name: p.name.trim() || 'Dự án chưa đặt tên',
    width: p.width,
    height: p.height,
    palette,
    layers: p.layers.map((l) => ({ ...l })),
    frames: p.frames.map((f) => ({ ...f })),
    cels,
  };
}
